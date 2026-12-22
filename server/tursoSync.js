import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { createClient } from '@libsql/client/http';

export const TURSO_SYNC_FILES = [
  'olympiq.db',
  'users.json',
  'bookmarks.json',
  'attempt-reviews.json',
  'performance-config.json',
  'accounts.xlsx',
  'results.xlsx',
  'questions.xlsx'
];

const STUDENT_SESSIONS_KEY = '_student_sessions.json';
const ADMIN_SESSIONS_KEY = '_admin_sessions.json';
const CHUNK_CHAR_LIMIT = 400_000;
const MAX_STORED_SESSIONS = 1000;

function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function splitChunks(str, limit = CHUNK_CHAR_LIMIT) {
  if (!str) return [''];
  const out = [];
  for (let i = 0; i < str.length; i += limit) {
    out.push(str.slice(i, i + limit));
  }
  return out;
}

function writeFileAtomic(targetPath, buffer) {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${targetPath}.turso-tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, targetPath);
}

function serializeSessionMap(map, limit = MAX_STORED_SESSIONS) {
  const entries = Array.from(map.entries());
  const trimmed = entries.length > limit ? entries.slice(entries.length - limit) : entries;
  return Buffer.from(JSON.stringify(trimmed), 'utf8');
}

function hydrateSessionMap(targetMap, buffer) {
  try {
    const parsed = JSON.parse(buffer.toString('utf8'));
    if (!Array.isArray(parsed)) return 0;
    let count = 0;
    for (const entry of parsed) {
      if (!Array.isArray(entry) || entry.length < 2) continue;
      const [token, val] = entry;
      if (!token || val === undefined || val === null) continue;
      if (typeof val === 'object' && Number.isFinite(val.expiresAt) && val.expiresAt < Date.now()) {
        continue;
      }
      targetMap.set(String(token), val);
      count += 1;
    }
    return count;
  } catch {
    return 0;
  }
}

export function createTursoSync({ dataDir, url, authToken }) {
  const normalizedUrl = String(url || '').trim();
  const normalizedToken = String(authToken || '').trim();

  if (!normalizedUrl) {
    return {
      enabled: false,
      attachDb() {},
      async hydrateAll() { return { enabled: false, restoredCount: 0, restoredKeys: [] }; },
      async seedMissingFiles() { return { seededCount: 0 }; },
      markFileDirty() {},
      markSessionsDirty() {},
      hasDirty() { return false; },
      async flush() { return { synced: 0 }; },
      getStatus() { return { enabled: false }; }
    };
  }

  const client = createClient({
    url: normalizedUrl,
    authToken: normalizedToken || undefined
  });

  let dbRef = null;
  let studentSessionsRef = null;
  let adminSessionsRef = null;
  let schemaReady = false;
  let flushTimer = null;
  let flushChain = Promise.resolve();
  const dirtyKeys = new Set();
  const lastSyncedHashes = new Map();
  const remotePresentKeys = new Set();
  let lastSyncAt = null;
  let lastError = '';

  async function ensureSchema() {
    if (schemaReady) return;
    await client.batch([
      `CREATE TABLE IF NOT EXISTS olympiq_cloud_meta (
        file_key TEXT PRIMARY KEY,
        total_chunks INTEGER NOT NULL,
        byte_size INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS olympiq_cloud_chunks (
        file_key TEXT NOT NULL,
        chunk_idx INTEGER NOT NULL,
        data_b64 TEXT NOT NULL,
        PRIMARY KEY (file_key, chunk_idx)
      );`
    ], 'write');
    schemaReady = true;
  }

  async function withRetry(fn, label = 'op') {
    let err;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        return await fn();
      } catch (e) {
        err = e;
        if (attempt === 3) break;
        await new Promise(resolve => setTimeout(resolve, attempt * 250));
      }
    }
    throw new Error(`[turso] ${label} failed: ${err?.message || err}`);
  }

  function readPayloadForKey(fileKey) {
    if (fileKey === STUDENT_SESSIONS_KEY) {
      return studentSessionsRef ? serializeSessionMap(studentSessionsRef) : null;
    }
    if (fileKey === ADMIN_SESSIONS_KEY) {
      return adminSessionsRef ? serializeSessionMap(adminSessionsRef) : null;
    }
    if (fileKey === 'olympiq.db') {
      if (dbRef) {
        const snapPath = path.join(dataDir, `.turso-snap-${process.pid}.db`);
        try {
          fs.rmSync(snapPath, { force: true });
          dbRef.exec('PRAGMA wal_checkpoint(PASSIVE);');
          dbRef.exec(`VACUUM INTO '${snapPath.replace(/'/g, "''")}'`);
          const buf = fs.readFileSync(snapPath);
          return buf;
        } finally {
          fs.rmSync(snapPath, { force: true });
        }
      }
    }
    const targetPath = path.join(dataDir, fileKey);
    if (!fs.existsSync(targetPath)) return null;
    return fs.readFileSync(targetPath);
  }

  async function uploadKey(fileKey) {
    const rawBuffer = readPayloadForKey(fileKey);
    if (!rawBuffer) return false;
    const hash = sha256Hex(rawBuffer);
    if (lastSyncedHashes.get(fileKey) === hash) {
      return false;
    }

    const compressed = zlib.gzipSync(rawBuffer, { level: 6 });
    const b64 = compressed.toString('base64');
    const chunks = splitChunks(b64, CHUNK_CHAR_LIMIT);
    const updatedAt = new Date().toISOString();

    await ensureSchema();
    const stmts = [
      {
        sql: 'DELETE FROM olympiq_cloud_chunks WHERE file_key = ?',
        args: [fileKey]
      },
      ...chunks.map((chunk, idx) => ({
        sql: 'INSERT INTO olympiq_cloud_chunks (file_key, chunk_idx, data_b64) VALUES (?, ?, ?)',
        args: [fileKey, idx, chunk]
      })),
      {
        sql: `INSERT INTO olympiq_cloud_meta (file_key, total_chunks, byte_size, sha256, updated_at)
              VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(file_key) DO UPDATE SET
                total_chunks = excluded.total_chunks,
                byte_size = excluded.byte_size,
                sha256 = excluded.sha256,
                updated_at = excluded.updated_at`,
        args: [fileKey, chunks.length, rawBuffer.length, hash, updatedAt]
      }
    ];

    await withRetry(() => client.batch(stmts, 'write'), `upload(${fileKey})`);
    lastSyncedHashes.set(fileKey, hash);
    remotePresentKeys.add(fileKey);
    lastSyncAt = updatedAt;
    lastError = '';
    return true;
  }

  async function runFlushCycle() {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    let totalSynced = 0;
    while (dirtyKeys.size > 0) {
      const batch = Array.from(dirtyKeys);
      dirtyKeys.clear();
      for (const key of batch) {
        try {
          const uploaded = await uploadKey(key);
          if (uploaded) totalSynced += 1;
        } catch (err) {
          lastError = err?.message || String(err);
          dirtyKeys.add(key);
          console.error(lastError);
          return { synced: totalSynced, error: lastError };
        }
      }
    }
    return { synced: totalSynced };
  }

  function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(() => {
      flushTimer = null;
      flush().catch(() => {});
    }, 150);
  }

  function flush() {
    flushChain = flushChain.then(() => runFlushCycle(), () => runFlushCycle());
    return flushChain;
  }

  return {
    enabled: true,

    attachDb(db) {
      dbRef = db || null;
    },

    async hydrateAll({ studentSessionsMap, adminSessionsMap } = {}) {
      studentSessionsRef = studentSessionsMap || studentSessionsRef;
      adminSessionsRef = adminSessionsMap || adminSessionsRef;

      try {
        await ensureSchema();
        const metaRes = await withRetry(
          () => client.execute('SELECT file_key, total_chunks, byte_size, sha256, updated_at FROM olympiq_cloud_meta'),
          'read-meta'
        );
        const restoredKeys = [];

        const metaRows = metaRes.rows || [];
        const hasNewDbKey = metaRows.some(r => String(r.file_key || '') === 'olympiq.db');

        for (const row of metaRows) {
          const fileKey = String(row.file_key || '');
          if (!fileKey) continue;
          remotePresentKeys.add(fileKey);

          const isLegacyDbMigrate = fileKey === 'olympiabee.db' && !hasNewDbKey;
          const targetFileKey = isLegacyDbMigrate ? 'olympiq.db' : fileKey;
          const isKnownFile = TURSO_SYNC_FILES.includes(targetFileKey);
          const isSessionKey = fileKey === STUDENT_SESSIONS_KEY || fileKey === ADMIN_SESSIONS_KEY;
          if (!isKnownFile && !isSessionKey) continue;

          const chunkRes = await withRetry(
            () => client.execute({
              sql: 'SELECT chunk_idx, data_b64 FROM olympiq_cloud_chunks WHERE file_key = ? ORDER BY chunk_idx ASC',
              args: [fileKey]
            }),
            `download(${fileKey})`
          );
          const expectedChunks = Number(row.total_chunks || 0);
          if (!chunkRes.rows || chunkRes.rows.length !== expectedChunks) {
            console.warn(`[turso] Skipping ${fileKey}: chunk count mismatch (${chunkRes.rows?.length || 0}/${expectedChunks})`);
            continue;
          }

          const compressed = Buffer.from(chunkRes.rows.map(c => String(c.data_b64 || '')).join(''), 'base64');
          const raw = zlib.gunzipSync(compressed);
          const actualHash = sha256Hex(raw);
          if (row.sha256 && actualHash !== String(row.sha256)) {
            console.warn(`[turso] Skipping ${fileKey}: sha256 mismatch`);
            continue;
          }

          if (fileKey === STUDENT_SESSIONS_KEY && studentSessionsRef) {
            hydrateSessionMap(studentSessionsRef, raw);
          } else if (fileKey === ADMIN_SESSIONS_KEY && adminSessionsRef) {
            hydrateSessionMap(adminSessionsRef, raw);
          } else if (isKnownFile) {
            const destPath = path.join(dataDir, targetFileKey);
            if (targetFileKey === 'olympiq.db') {
              fs.rmSync(`${destPath}-wal`, { force: true });
              fs.rmSync(`${destPath}-shm`, { force: true });
            }
            writeFileAtomic(destPath, raw);
          }

          if (!isLegacyDbMigrate) {
            lastSyncedHashes.set(targetFileKey, actualHash);
          }
          restoredKeys.push(targetFileKey);
        }

        if (restoredKeys.length > 0) {
          lastSyncAt = new Date().toISOString();
          console.log(`[turso] Hydrated ${restoredKeys.length} store(s) from Turso: ${restoredKeys.join(', ')}`);
        } else {
          console.log('[turso] Connected to Turso (empty cloud store — will seed from starter data).');
        }
        return { enabled: true, restoredCount: restoredKeys.length, restoredKeys };
      } catch (err) {
        lastError = err?.message || String(err);
        console.error('[turso] Hydrate failed, continuing with local data:', lastError);
        return { enabled: true, restoredCount: 0, restoredKeys: [], error: lastError };
      }
    },

    async seedMissingFiles({ studentSessionsMap, adminSessionsMap } = {}) {
      if (studentSessionsMap) studentSessionsRef = studentSessionsMap;
      if (adminSessionsMap) adminSessionsRef = adminSessionsMap;
      let seededCount = 0;
      for (const fileKey of [...TURSO_SYNC_FILES, STUDENT_SESSIONS_KEY, ADMIN_SESSIONS_KEY]) {
        if (remotePresentKeys.has(fileKey)) continue;
        try {
          const ok = await uploadKey(fileKey);
          if (ok) seededCount += 1;
        } catch (err) {
          lastError = err?.message || String(err);
          console.error(`[turso] Seed ${fileKey} failed:`, lastError);
        }
      }
      if (seededCount > 0) {
        console.log(`[turso] Seeded ${seededCount} initial store(s) to Turso.`);
      }
      return { seededCount };
    },

    markFileDirty(fileName) {
      if (!fileName) return;
      dirtyKeys.add(String(fileName));
      scheduleFlush();
    },

    markSessionsDirty(kind = 'student') {
      dirtyKeys.add(kind === 'admin' ? ADMIN_SESSIONS_KEY : STUDENT_SESSIONS_KEY);
      scheduleFlush();
    },

    hasDirty() {
      return dirtyKeys.size > 0;
    },

    flush,

    getStatus() {
      return {
        enabled: true,
        dirtyCount: dirtyKeys.size,
        syncedKeys: Array.from(remotePresentKeys),
        lastSyncAt,
        lastError: lastError || null
      };
    }
  };
}
