import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_PLANS = [
  {
    plan_id: 'plan-free',
    plan_code: 'free',
    plan_name: 'Free Plan',
    price_inr: 0,
    duration_days: 0,
    is_free: 1,
    active_status: 1,
    sort_order: 1,
    features: [
      'Limited free mock tests',
      'Basic result summary',
      'Limited answer explanations'
    ]
  },
  {
    plan_id: 'plan-monthly-premium',
    plan_code: 'monthly-premium',
    plan_name: 'Monthly Premium',
    price_inr: 99,
    duration_days: 30,
    is_free: 0,
    active_status: 1,
    sort_order: 2,
    features: [
      '30 days of Premium access',
      'Access to all included Premium Mock Tests',
      'Detailed Answer Explanations',
      'Exam History',
      'Performance Analytics'
    ]
  },
  {
    plan_id: 'plan-yearly-premium',
    plan_code: 'yearly-premium',
    plan_name: 'Yearly Premium',
    price_inr: 499,
    duration_days: 365,
    is_free: 0,
    active_status: 1,
    sort_order: 3,
    features: [
      '365 days of Premium access',
      'All Monthly Premium benefits',
      'Full preparation library access',
      'Best value for full-year Olympiad prep'
    ]
  }
];

function safeParseJson(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function createSubscriptionStore(dataDir) {
  const dbPath = path.join(dataDir, 'olympiq.db');
  const legacyDbPath = path.join(dataDir, 'olympiabee.db');
  if (!fs.existsSync(dbPath) && fs.existsSync(legacyDbPath)) {
    try {
      const legacyDb = new DatabaseSync(legacyDbPath);
      legacyDb.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      legacyDb.close();
    } catch {}
    fs.copyFileSync(legacyDbPath, dbPath);
  }
  const db = new DatabaseSync(dbPath);
  let onMutation = null;
  let txDepth = 0;
  let txDirty = false;
  const rawExec = db.exec.bind(db);
  const rawPrepare = db.prepare.bind(db);

  function notifyMutation(sql = '') {
    if (!onMutation) return;
    if (/^\s*(VACUUM\s+INTO|PRAGMA\s+wal_checkpoint)\b/i.test(sql)) return;
    if (txDepth > 0) {
      txDirty = true;
      return;
    }
    try { onMutation(); } catch {}
  }

  db.exec = function wrappedExec(sql) {
    const text = String(sql || '');
    const isBegin = /^\s*BEGIN\b/i.test(text);
    const isCommit = /^\s*(COMMIT|END)\b/i.test(text);
    const isRollback = /^\s*ROLLBACK\b/i.test(text);
    if (isBegin) txDepth += 1;
    const res = rawExec(sql);
    if (isCommit) {
      const wasDirty = txDirty;
      txDepth = Math.max(0, txDepth - 1);
      if (txDepth === 0) {
        txDirty = false;
        if (wasDirty && onMutation) {
          try { onMutation(); } catch {}
        }
      }
    } else if (isRollback) {
      txDepth = Math.max(0, txDepth - 1);
      if (txDepth === 0) txDirty = false;
    } else if (/\b(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP|VACUUM)\b/i.test(text)) {
      notifyMutation(text);
    }
    return res;
  };

  db.prepare = function wrappedPrepare(sql) {
    const stmt = rawPrepare(sql);
    if (!/\b(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP)\b/i.test(String(sql || ''))) {
      return stmt;
    }
    const rawRun = stmt.run.bind(stmt);
    stmt.run = function wrappedRun(...args) {
      const res = rawRun(...args);
      notifyMutation(sql);
      return res;
    };
    return stmt;
  };

  function setMutationListener(fn) {
    onMutation = typeof fn === 'function' ? fn : null;
  }

  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  function runMigration(version, name, sql) {
    const existing = db.prepare('SELECT 1 FROM schema_migrations WHERE version = ?').get(version);
    if (existing) return;
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)').run(
        version,
        name,
        new Date().toISOString()
      );
      db.exec('COMMIT;');
    } catch (err) {
      try { db.exec('ROLLBACK;'); } catch {}
      throw err;
    }
  }

  runMigration(
    '001',
    'initial_subscription_schema',
    `
    CREATE TABLE IF NOT EXISTS users (
      user_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      mobile_number TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscription_plans (
      plan_id TEXT PRIMARY KEY,
      plan_name TEXT NOT NULL,
      plan_code TEXT NOT NULL UNIQUE,
      price_inr REAL NOT NULL CHECK (price_inr >= 0),
      duration_days INTEGER NOT NULL CHECK (duration_days >= 0),
      features_json TEXT NOT NULL,
      is_free INTEGER NOT NULL DEFAULT 0 CHECK (is_free IN (0, 1)),
      active_status INTEGER NOT NULL DEFAULT 1 CHECK (active_status IN (0, 1)),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_subscriptions (
      subscription_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL REFERENCES subscription_plans(plan_id) ON DELETE RESTRICT,
      start_date TEXT NOT NULL,
      expiry_date TEXT,
      status TEXT NOT NULL CHECK (status IN ('active', 'expired', 'revoked', 'pending', 'superseded')),
      payment_reference TEXT,
      granted_by TEXT,
      grant_reason TEXT,
      revoked_at TEXT,
      revoke_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      payment_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      subscription_id TEXT REFERENCES user_subscriptions(subscription_id) ON DELETE SET NULL,
      plan_id TEXT NOT NULL REFERENCES subscription_plans(plan_id) ON DELETE RESTRICT,
      provider TEXT NOT NULL,
      provider_order_id TEXT UNIQUE,
      provider_payment_id TEXT UNIQUE,
      amount_inr REAL NOT NULL CHECK (amount_inr >= 0),
      amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
      currency TEXT NOT NULL DEFAULT 'INR',
      payment_status TEXT NOT NULL CHECK (payment_status IN ('created', 'pending', 'captured', 'failed', 'refunded', 'partially_refunded')),
      failure_reason TEXT,
      refund_id TEXT,
      refund_amount_paise INTEGER NOT NULL DEFAULT 0,
      refund_status TEXT,
      signature_verified INTEGER NOT NULL DEFAULT 0 CHECK (signature_verified IN (0, 1)),
      raw_payload_json TEXT,
      created_at TEXT NOT NULL,
      verified_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      event_id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      event_type TEXT NOT NULL,
      provider_order_id TEXT,
      provider_payment_id TEXT,
      processed_at TEXT NOT NULL,
      payload_json TEXT
    );

    CREATE TABLE IF NOT EXISTS test_access (
      test_id TEXT PRIMARY KEY,
      class_number INTEGER NOT NULL CHECK (class_number BETWEEN 1 AND 10),
      olympiad TEXT NOT NULL DEFAULT 'OlympIQ',
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL DEFAULT '',
      test_name TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 5 CHECK (duration_minutes > 0),
      total_questions INTEGER NOT NULL DEFAULT 0,
      total_marks INTEGER NOT NULL DEFAULT 0,
      access_type TEXT NOT NULL DEFAULT 'free' CHECK (access_type IN ('free', 'premium')),
      published_status INTEGER NOT NULL DEFAULT 1 CHECK (published_status IN (0, 1)),
      premium_requirement TEXT NOT NULL DEFAULT 'None',
      updated_at TEXT NOT NULL,
      UNIQUE (class_number, subject)
    );

    CREATE TABLE IF NOT EXISTS subscription_audit_logs (
      log_id TEXT PRIMARY KEY,
      actor_type TEXT NOT NULL,
      actor_id TEXT,
      target_user_id TEXT,
      action TEXT NOT NULL,
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_user_subs_lookup ON user_subscriptions(user_id, status, expiry_date);
    CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(payment_status);
    CREATE INDEX IF NOT EXISTS idx_test_access_class ON test_access(class_number, published_status, access_type);
    CREATE INDEX IF NOT EXISTS idx_audit_target ON subscription_audit_logs(target_user_id, created_at);
    `
  );

  runMigration(
    '002_student_feedback',
    'Student ratings and feedback table',
    `
    CREATE TABLE IF NOT EXISTS student_feedback (
      feedback_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      student_email TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      category TEXT NOT NULL DEFAULT 'general',
      message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_student_feedback_user ON student_feedback(user_id, created_at);
    `
  );

  // Seed default plans idempotently if missing
  const nowIso = new Date().toISOString();
  const insertSeedPlan = db.prepare(`
    INSERT OR IGNORE INTO subscription_plans
      (plan_id, plan_name, plan_code, price_inr, duration_days, features_json, is_free, active_status, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const plan of DEFAULT_PLANS) {
    insertSeedPlan.run(
      plan.plan_id,
      plan.plan_name,
      plan.plan_code,
      plan.price_inr,
      plan.duration_days,
      JSON.stringify(plan.features),
      plan.is_free,
      plan.active_status,
      plan.sort_order,
      nowIso,
      nowIso
    );
  }

  function withTransaction(fn) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      db.exec('COMMIT;');
      return result;
    } catch (err) {
      try { db.exec('ROLLBACK;'); } catch {}
      throw err;
    }
  }

  function logAudit({ actorType, actorId = '', targetUserId = '', action, details = {} }) {
    db.prepare(`
      INSERT INTO subscription_audit_logs (log_id, actor_type, actor_id, target_user_id, action, details_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      String(actorType || 'system'),
      String(actorId || ''),
      String(targetUserId || ''),
      String(action || 'EVENT'),
      JSON.stringify(details),
      new Date().toISOString()
    );
  }

  function formatPlanRow(row) {
    if (!row) return null;
    return {
      planId: row.plan_id,
      planCode: row.plan_code,
      planName: row.plan_name,
      priceInr: Number(row.price_inr),
      durationDays: Number(row.duration_days),
      features: safeParseJson(row.features_json, []),
      isFree: Boolean(row.is_free),
      activeStatus: Boolean(row.active_status),
      sortOrder: Number(row.sort_order),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function formatTestRow(row) {
    if (!row) return null;
    return {
      testId: row.test_id,
      classNumber: Number(row.class_number),
      olympiad: row.olympiad,
      subject: row.subject,
      chapter: row.chapter,
      testName: row.test_name,
      durationMinutes: Number(row.duration_minutes),
      totalQuestions: Number(row.total_questions),
      totalMarks: Number(row.total_marks),
      accessType: row.access_type,
      publishedStatus: Boolean(row.published_status),
      premiumRequirement: row.premium_requirement,
      updatedAt: row.updated_at
    };
  }

  function formatSubscriptionRow(row) {
    if (!row) return null;
    return {
      subscriptionId: row.subscription_id,
      userId: row.user_id,
      userName: row.user_name || undefined,
      userEmail: row.user_email || undefined,
      userMobile: row.user_mobile || undefined,
      planId: row.plan_id,
      planCode: row.plan_code || undefined,
      planName: row.plan_name || undefined,
      priceInr: row.price_inr !== undefined ? Number(row.price_inr) : undefined,
      durationDays: row.duration_days !== undefined ? Number(row.duration_days) : undefined,
      features: row.features_json ? safeParseJson(row.features_json, []) : undefined,
      startDate: row.start_date,
      expiryDate: row.expiry_date,
      status: row.status,
      paymentReference: row.payment_reference || '',
      grantedBy: row.granted_by || '',
      grantReason: row.grant_reason || '',
      revokedAt: row.revoked_at || '',
      revokeReason: row.revoke_reason || '',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function formatPaymentRow(row) {
    if (!row) return null;
    return {
      paymentId: row.payment_id,
      userId: row.user_id,
      userName: row.user_name || undefined,
      userEmail: row.user_email || undefined,
      subscriptionId: row.subscription_id || '',
      planId: row.plan_id,
      planName: row.plan_name || undefined,
      provider: row.provider,
      providerOrderId: row.provider_order_id || '',
      providerPaymentId: row.provider_payment_id || '',
      amountInr: Number(row.amount_inr),
      amountPaise: Number(row.amount_paise),
      currency: row.currency,
      paymentStatus: row.payment_status,
      failureReason: row.failure_reason || '',
      refundId: row.refund_id || '',
      refundAmountPaise: Number(row.refund_amount_paise || 0),
      refundStatus: row.refund_status || '',
      signatureVerified: Boolean(row.signature_verified),
      createdAt: row.created_at,
      verifiedAt: row.verified_at || '',
      updatedAt: row.updated_at
    };
  }

  function syncUser(student) {
    if (!student?.id || !student?.email) return;
    db.prepare(`
      INSERT INTO users (user_id, name, email, mobile_number, created_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        name = excluded.name,
        email = excluded.email,
        mobile_number = excluded.mobile_number
    `).run(
      String(student.id),
      String(student.name || 'Student').trim(),
      String(student.email).trim().toLowerCase(),
      student.mobile ? String(student.mobile) : null,
      student.registeredAt || new Date().toISOString()
    );
  }

  function syncUsersFromList(users) {
    if (!Array.isArray(users) || !users.length) return;
    withTransaction(() => {
      for (const user of users) syncUser(user);
    });
  }

  function listPlans({ includeInactive = false } = {}) {
    const sql = includeInactive
      ? 'SELECT * FROM subscription_plans ORDER BY sort_order ASC, price_inr ASC, created_at ASC'
      : 'SELECT * FROM subscription_plans WHERE active_status = 1 ORDER BY sort_order ASC, price_inr ASC, created_at ASC';
    return db.prepare(sql).all().map(formatPlanRow);
  }

  function getPlanById(planId) {
    const row = db.prepare('SELECT * FROM subscription_plans WHERE plan_id = ?').get(String(planId || '').trim());
    return formatPlanRow(row);
  }

  function createOrUpdatePlan(input, { planId = null, actorId = 'admin' } = {}) {
    const existing = planId
      ? db.prepare('SELECT * FROM subscription_plans WHERE plan_id = ?').get(planId)
      : null;
    if (planId && !existing) throw new Error('Subscription plan not found.');

    const planName = input?.planName !== undefined
      ? String(input.planName || '').trim()
      : (existing ? existing.plan_name : '');
    const rawCode = (
      input?.planCode !== undefined
        ? String(input.planCode || '')
        : (input?.planName !== undefined ? planName : (existing ? existing.plan_code : planName))
    )
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const priceInr = input?.priceInr !== undefined
      ? Number(input.priceInr)
      : (existing ? Number(existing.price_inr) : NaN);
    const durationDays = input?.durationDays !== undefined
      ? Number(input.durationDays)
      : (existing ? Number(existing.duration_days) : NaN);
    const isFree = input?.isFree !== undefined
      ? (Boolean(input.isFree) || priceInr === 0 ? 1 : 0)
      : (priceInr === 0 ? 1 : (existing && input?.priceInr === undefined ? Number(existing.is_free) : 0));
    const activeStatus = input?.activeStatus !== undefined
      ? (input.activeStatus ? 1 : 0)
      : (existing ? Number(existing.active_status) : 1);
    const sortOrder = input?.sortOrder !== undefined && Number.isFinite(Number(input.sortOrder))
      ? Math.round(Number(input.sortOrder))
      : (existing ? Number(existing.sort_order) : 10);
    const features = input?.features !== undefined
      ? (Array.isArray(input.features)
          ? input.features.map(item => String(item || '').trim()).filter(Boolean)
          : String(input.features || '').split(/\r?\n|,/).map(item => item.trim()).filter(Boolean))
      : (existing ? safeParseJson(existing.features_json, []) : []);

    if (!planName) throw new Error('Plan name is required.');
    if (!rawCode) throw new Error('Plan code is required.');
    if (!Number.isFinite(priceInr) || priceInr < 0) throw new Error('Plan price must be 0 or higher.');
    if (!Number.isInteger(durationDays) || durationDays < 0) throw new Error('Duration days must be 0 or a positive integer.');
    if (!isFree && durationDays < 1) throw new Error('Paid plans must have a duration of at least 1 day.');
    if (!features.length) throw new Error('Include at least one feature for the plan.');

    const now = new Date().toISOString();
    return withTransaction(() => {
      if (planId) {
        db.prepare(`
          UPDATE subscription_plans
          SET plan_name = ?, plan_code = ?, price_inr = ?, duration_days = ?, features_json = ?,
              is_free = ?, active_status = ?, sort_order = ?, updated_at = ?
          WHERE plan_id = ?
        `).run(
          planName,
          rawCode,
          priceInr,
          durationDays,
          JSON.stringify(features),
          isFree,
          activeStatus,
          sortOrder,
          now,
          planId
        );
        logAudit({
          actorType: 'admin',
          actorId,
          action: 'PLAN_UPDATED',
          details: { planId, planName, priceInr, durationDays, activeStatus: Boolean(activeStatus) }
        });
        return getPlanById(planId);
      }

      const newId = `plan-${rawCode}-${crypto.randomUUID().slice(0, 6)}`;
      db.prepare(`
        INSERT INTO subscription_plans
          (plan_id, plan_name, plan_code, price_inr, duration_days, features_json, is_free, active_status, sort_order, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newId,
        planName,
        rawCode,
        priceInr,
        durationDays,
        JSON.stringify(features),
        isFree,
        activeStatus,
        sortOrder,
        now,
        now
      );
      logAudit({
        actorType: 'admin',
        actorId,
        action: 'PLAN_CREATED',
        details: { planId: newId, planName, priceInr, durationDays }
      });
      return getPlanById(newId);
    });
  }

  function syncTestsFromQuestions(questions) {
    if (!Array.isArray(questions)) return [];
    const grouped = new Map();
    for (const q of questions) {
      const key = `${q.classNumber}::${q.subject.toLowerCase()}`;
      const existing = grouped.get(key) || {
        classNumber: q.classNumber,
        subject: q.subject,
        chapters: new Set(),
        olympiads: new Set(),
        explicitTestId: '',
        explicitTestName: '',
        explicitAccessType: '',
        explicitDuration: null,
        explicitPublished: null,
        totalQuestions: 0,
        totalMarks: 0
      };
      existing.totalQuestions += 1;
      existing.totalMarks += Number(q.marks || 1);
      if (q.chapter) existing.chapters.add(q.chapter);
      if (q.olympiad) existing.olympiads.add(q.olympiad);
      if (!existing.explicitTestId && q.testId) existing.explicitTestId = q.testId;
      if (!existing.explicitTestName && q.testName) existing.explicitTestName = q.testName;
      if (!existing.explicitAccessType && q.accessType) existing.explicitAccessType = q.accessType;
      if (!existing.explicitDuration && q.durationMinutes) existing.explicitDuration = q.durationMinutes;
      if (existing.explicitPublished === null && q.publishedStatus !== null && q.publishedStatus !== undefined) {
        existing.explicitPublished = q.publishedStatus;
      }
      grouped.set(key, existing);
    }

    const now = new Date().toISOString();
    withTransaction(() => {
      const findStmt = db.prepare('SELECT * FROM test_access WHERE class_number = ? AND LOWER(subject) = LOWER(?)');
      const insertStmt = db.prepare(`
        INSERT INTO test_access
          (test_id, class_number, olympiad, subject, chapter, test_name, duration_minutes, total_questions, total_marks, access_type, published_status, premium_requirement, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const updateCountsStmt = db.prepare(`
        UPDATE test_access
        SET total_questions = ?, total_marks = ?, chapter = CASE WHEN chapter = '' THEN ? ELSE chapter END, updated_at = ?
        WHERE test_id = ?
      `);

      for (const item of grouped.values()) {
        const chapterList = Array.from(item.chapters).join(', ');
        const existing = findStmt.get(item.classNumber, item.subject);
        if (existing) {
          updateCountsStmt.run(item.totalQuestions, item.totalMarks, chapterList, now, existing.test_id);
        } else {
          const slug = item.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
          const testId = item.explicitTestId || `test-c${item.classNumber}-${slug || 'exam'}`;
          const accessType = item.explicitAccessType === 'premium' ? 'premium' : 'free';
          const published = item.explicitPublished === false ? 0 : 1;
          const olympiad = Array.from(item.olympiads)[0] || 'OlympIQ';
          const testName = item.explicitTestName || `Class ${item.classNumber} ${item.subject} Exam`;
          const durationMinutes = Number.isFinite(Number(item.explicitDuration)) && Number(item.explicitDuration) > 0
            ? Math.round(Number(item.explicitDuration))
            : 5;
          insertStmt.run(
            testId,
            item.classNumber,
            olympiad,
            item.subject,
            chapterList,
            testName,
            durationMinutes,
            item.totalQuestions,
            item.totalMarks,
            accessType,
            published,
            accessType === 'premium' ? 'Active Premium Subscription' : 'None',
            now
          );
        }
      }
    });

    return listTests({ includeUnpublished: true });
  }

  function listTests({ classNumber = null, includeUnpublished = false } = {}) {
    const conditions = [];
    const params = [];
    if (classNumber !== null && classNumber !== undefined) {
      conditions.push('class_number = ?');
      params.push(Number(classNumber));
    }
    if (!includeUnpublished) {
      conditions.push('published_status = 1');
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(`SELECT * FROM test_access ${where} ORDER BY class_number ASC, subject ASC`).all(...params).map(formatTestRow);
  }

  function getTestByClassAndSubject(classNumber, subject) {
    const row = db
      .prepare('SELECT * FROM test_access WHERE class_number = ? AND LOWER(subject) = LOWER(?)')
      .get(Number(classNumber), String(subject || '').trim());
    return formatTestRow(row);
  }

  function updateTestAccess(testId, patch, actorId = 'admin') {
    const existing = db.prepare('SELECT * FROM test_access WHERE test_id = ?').get(String(testId || '').trim());
    if (!existing) throw new Error('Test not found.');
    const accessType = patch?.accessType !== undefined
      ? (String(patch.accessType).toLowerCase() === 'premium' ? 'premium' : 'free')
      : existing.access_type;
    const publishedStatus = patch?.publishedStatus !== undefined
      ? (patch.publishedStatus === false || patch.publishedStatus === 0 || String(patch.publishedStatus).toLowerCase() === 'draft' || String(patch.publishedStatus).toLowerCase() === 'false' ? 0 : 1)
      : existing.published_status;
    const olympiad = patch?.olympiad !== undefined ? String(patch.olympiad).trim() || 'OlympIQ' : existing.olympiad;
    const chapter = patch?.chapter !== undefined ? String(patch.chapter).trim() : existing.chapter;
    const testName = patch?.testName !== undefined ? String(patch.testName).trim() || existing.test_name : existing.test_name;
    const durationMinutes = patch?.durationMinutes !== undefined
      ? Math.max(1, Math.round(Number(patch.durationMinutes)))
      : existing.duration_minutes;
    const premiumRequirement = patch?.premiumRequirement !== undefined
      ? String(patch.premiumRequirement).trim()
      : (accessType === 'premium' ? 'Active Premium Subscription' : 'None');
    const now = new Date().toISOString();

    withTransaction(() => {
      db.prepare(`
        UPDATE test_access
        SET olympiad = ?, chapter = ?, test_name = ?, duration_minutes = ?, access_type = ?,
            published_status = ?, premium_requirement = ?, updated_at = ?
        WHERE test_id = ?
      `).run(olympiad, chapter, testName, durationMinutes, accessType, publishedStatus, premiumRequirement, now, existing.test_id);
      logAudit({
        actorType: 'admin',
        actorId,
        action: 'TEST_ACCESS_UPDATED',
        details: { testId: existing.test_id, accessType, publishedStatus: Boolean(publishedStatus) }
      });
    });

    return formatTestRow(db.prepare('SELECT * FROM test_access WHERE test_id = ?').get(existing.test_id));
  }

  function syncExpiredSubscriptions(userId = null, nowMs = Date.now()) {
    const nowIso = new Date(nowMs).toISOString();
    const selectSql = userId
      ? "SELECT * FROM user_subscriptions WHERE user_id = ? AND status = 'active' AND expiry_date IS NOT NULL"
      : "SELECT * FROM user_subscriptions WHERE status = 'active' AND expiry_date IS NOT NULL";
    const rows = userId ? db.prepare(selectSql).all(userId) : db.prepare(selectSql).all();
    const expiredIds = rows.filter(r => {
      const expMs = Date.parse(r.expiry_date);
      return Number.isFinite(expMs) && expMs <= nowMs;
    });
    if (!expiredIds.length) return 0;

    withTransaction(() => {
      const upd = db.prepare("UPDATE user_subscriptions SET status = 'expired', updated_at = ? WHERE subscription_id = ?");
      for (const row of expiredIds) {
        upd.run(nowIso, row.subscription_id);
        logAudit({
          actorType: 'system',
          targetUserId: row.user_id,
          action: 'SUBSCRIPTION_EXPIRED',
          details: { subscriptionId: row.subscription_id, planId: row.plan_id, expiryDate: row.expiry_date }
        });
      }
    });
    return expiredIds.length;
  }

  function getUserSubscriptionSummary(userId, nowMs = Date.now()) {
    syncExpiredSubscriptions(userId, nowMs);
    const activeRow = db.prepare(`
      SELECT s.*, p.plan_name, p.plan_code, p.price_inr, p.duration_days, p.features_json, p.is_free
      FROM user_subscriptions s
      JOIN subscription_plans p ON p.plan_id = s.plan_id
      WHERE s.user_id = ? AND s.status = 'active' AND p.is_free = 0
      ORDER BY s.expiry_date DESC, s.created_at DESC
      LIMIT 1
    `).get(userId);

    const freePlan = formatPlanRow(db.prepare('SELECT * FROM subscription_plans WHERE is_free = 1 ORDER BY sort_order ASC LIMIT 1').get());
    const premiumTestsCount = Number(
      db.prepare("SELECT COUNT(*) AS cnt FROM test_access WHERE published_status = 1 AND access_type = 'premium'").get()?.cnt || 0
    );

    if (activeRow) {
      const expMs = activeRow.expiry_date ? Date.parse(activeRow.expiry_date) : null;
      const remainingDays = expMs !== null && Number.isFinite(expMs)
        ? Math.max(0, Math.ceil((expMs - nowMs) / DAY_MS))
        : null;
      return {
        isPremium: true,
        status: 'active',
        subscriptionId: activeRow.subscription_id,
        planId: activeRow.plan_id,
        planCode: activeRow.plan_code,
        planName: activeRow.plan_name,
        priceInr: Number(activeRow.price_inr),
        durationDays: Number(activeRow.duration_days),
        features: safeParseJson(activeRow.features_json, []),
        startDate: activeRow.start_date,
        expiryDate: activeRow.expiry_date,
        remainingDays,
        expiringSoon: remainingDays !== null && remainingDays <= 5,
        paymentReference: activeRow.payment_reference || '',
        grantedBy: activeRow.granted_by || '',
        grantReason: activeRow.grant_reason || '',
        availablePremiumTests: premiumTestsCount,
        serverTime: new Date(nowMs).toISOString()
      };
    }

    const lastEnded = db.prepare(`
      SELECT s.*, p.plan_name, p.plan_code, p.price_inr, p.duration_days, p.features_json
      FROM user_subscriptions s
      JOIN subscription_plans p ON p.plan_id = s.plan_id
      WHERE s.user_id = ? AND s.status IN ('expired', 'revoked')
      ORDER BY s.updated_at DESC, s.created_at DESC
      LIMIT 1
    `).get(userId);

    return {
      isPremium: false,
      status: lastEnded ? lastEnded.status : 'free',
      subscriptionId: lastEnded ? lastEnded.subscription_id : null,
      planId: freePlan?.planId || 'plan-free',
      planCode: freePlan?.planCode || 'free',
      planName: freePlan?.planName || 'Free Plan',
      priceInr: 0,
      durationDays: 0,
      features: freePlan?.features || [],
      startDate: lastEnded ? lastEnded.start_date : null,
      expiryDate: lastEnded ? lastEnded.expiry_date : null,
      remainingDays: 0,
      expiringSoon: false,
      expiredPlanName: lastEnded ? lastEnded.plan_name : null,
      revokeReason: lastEnded?.status === 'revoked' ? (lastEnded.revoke_reason || '') : '',
      availablePremiumTests: premiumTestsCount,
      serverTime: new Date(nowMs).toISOString()
    };
  }

  function createPendingOrderPayment({ userId, planId, providerOrderId, amountInr, amountPaise, currency = 'INR', provider = 'razorpay' }) {
    const now = new Date().toISOString();
    const paymentId = crypto.randomUUID();
    db.prepare(`
      INSERT INTO payments
        (payment_id, user_id, subscription_id, plan_id, provider, provider_order_id, amount_inr, amount_paise, currency, payment_status, signature_verified, created_at, updated_at)
      VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, 'created', 0, ?, ?)
    `).run(paymentId, userId, planId, provider, providerOrderId, amountInr, amountPaise, currency, now, now);
    logAudit({
      actorType: 'user',
      actorId: userId,
      targetUserId: userId,
      action: 'PAYMENT_ORDER_CREATED',
      details: { paymentId, planId, providerOrderId, amountInr, amountPaise }
    });
    return formatPaymentRow(db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(paymentId));
  }

  function getPaymentByOrderId(orderId) {
    const row = db.prepare(`
      SELECT p.*, pl.plan_name, u.name AS user_name, u.email AS user_email
      FROM payments p
      JOIN subscription_plans pl ON pl.plan_id = p.plan_id
      JOIN users u ON u.user_id = p.user_id
      WHERE p.provider_order_id = ?
    `).get(String(orderId || '').trim());
    return formatPaymentRow(row);
  }

  function getUserPayments(userId) {
    return db.prepare(`
      SELECT p.*, pl.plan_name
      FROM payments p
      JOIN subscription_plans pl ON pl.plan_id = p.plan_id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `).all(userId).map(formatPaymentRow);
  }

  function activateSubscriptionForPayment({
    orderId,
    providerPaymentId,
    signatureVerified = true,
    rawPayload = null,
    actorType = 'system',
    actorId = '',
    nowMs = Date.now()
  }) {
    return withTransaction(() => {
      syncExpiredSubscriptions(null, nowMs);
      const payment = db.prepare('SELECT * FROM payments WHERE provider_order_id = ?').get(orderId);
      if (!payment) throw new Error('Payment order not found.');

      if (payment.payment_status === 'captured' && payment.subscription_id) {
        const existingSub = db.prepare(`
          SELECT s.*, p.plan_name, p.plan_code, p.price_inr, p.duration_days, p.features_json
          FROM user_subscriptions s
          JOIN subscription_plans p ON p.plan_id = s.plan_id
          WHERE s.subscription_id = ?
        `).get(payment.subscription_id);
        return {
          alreadyProcessed: true,
          payment: formatPaymentRow(payment),
          subscription: formatSubscriptionRow(existingSub)
        };
      }

      if (payment.payment_status === 'refunded') {
        throw new Error('This payment has already been refunded.');
      }

      const plan = db.prepare('SELECT * FROM subscription_plans WHERE plan_id = ?').get(payment.plan_id);
      if (!plan) throw new Error('Associated subscription plan not found.');

      const currentActive = db.prepare(`
        SELECT s.* FROM user_subscriptions s
        JOIN subscription_plans p ON p.plan_id = s.plan_id
        WHERE s.user_id = ? AND s.status = 'active' AND p.is_free = 0
        ORDER BY s.expiry_date DESC
        LIMIT 1
      `).get(payment.user_id);

      const nowIso = new Date(nowMs).toISOString();
      const baseMs = currentActive?.expiry_date && Date.parse(currentActive.expiry_date) > nowMs
        ? Date.parse(currentActive.expiry_date)
        : nowMs;
      const expiryIso = new Date(baseMs + Number(plan.duration_days) * DAY_MS).toISOString();

      if (currentActive) {
        db.prepare("UPDATE user_subscriptions SET status = 'superseded', updated_at = ? WHERE subscription_id = ?")
          .run(nowIso, currentActive.subscription_id);
      }

      const subscriptionId = crypto.randomUUID();
      db.prepare(`
        INSERT INTO user_subscriptions
          (subscription_id, user_id, plan_id, start_date, expiry_date, status, payment_reference, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)
      `).run(subscriptionId, payment.user_id, plan.plan_id, nowIso, expiryIso, providerPaymentId || orderId, nowIso, nowIso);

      db.prepare(`
        UPDATE payments
        SET subscription_id = ?, provider_payment_id = ?, payment_status = 'captured',
            signature_verified = ?, raw_payload_json = ?, verified_at = ?, updated_at = ?
        WHERE payment_id = ?
      `).run(
        subscriptionId,
        providerPaymentId || payment.provider_payment_id,
        signatureVerified ? 1 : payment.signature_verified,
        rawPayload ? JSON.stringify(rawPayload) : payment.raw_payload_json,
        nowIso,
        nowIso,
        payment.payment_id
      );

      logAudit({
        actorType,
        actorId,
        targetUserId: payment.user_id,
        action: 'SUBSCRIPTION_ACTIVATED',
        details: {
          subscriptionId,
          paymentId: payment.payment_id,
          planId: plan.plan_id,
          providerOrderId: orderId,
          providerPaymentId,
          expiryDate: expiryIso
        }
      });

      const savedSub = db.prepare(`
        SELECT s.*, p.plan_name, p.plan_code, p.price_inr, p.duration_days, p.features_json
        FROM user_subscriptions s
        JOIN subscription_plans p ON p.plan_id = s.plan_id
        WHERE s.subscription_id = ?
      `).get(subscriptionId);
      const savedPay = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(payment.payment_id);
      return {
        alreadyProcessed: false,
        payment: formatPaymentRow(savedPay),
        subscription: formatSubscriptionRow(savedSub)
      };
    });
  }

  function markPaymentPending({ orderId, providerPaymentId = null, rawPayload = null }) {
    const now = new Date().toISOString();
    return withTransaction(() => {
      const payment = db.prepare('SELECT * FROM payments WHERE provider_order_id = ?').get(orderId);
      if (!payment) return null;
      if (payment.payment_status === 'captured' || payment.payment_status === 'refunded') {
        return formatPaymentRow(payment);
      }
      db.prepare(`
        UPDATE payments
        SET payment_status = 'pending',
            provider_payment_id = COALESCE(?, provider_payment_id),
            raw_payload_json = COALESCE(?, raw_payload_json),
            updated_at = ?
        WHERE payment_id = ?
      `).run(providerPaymentId, rawPayload ? JSON.stringify(rawPayload) : null, now, payment.payment_id);
      return formatPaymentRow(db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(payment.payment_id));
    });
  }

  function markPaymentFailed({ orderId, providerPaymentId = null, reason = 'Payment failed', rawPayload = null, actorType = 'system' }) {
    const now = new Date().toISOString();
    return withTransaction(() => {
      const payment = db.prepare('SELECT * FROM payments WHERE provider_order_id = ?').get(orderId);
      if (!payment) return null;
      if (payment.payment_status === 'captured' || payment.payment_status === 'refunded') {
        return formatPaymentRow(payment);
      }
      db.prepare(`
        UPDATE payments
        SET payment_status = 'failed',
            provider_payment_id = COALESCE(?, provider_payment_id),
            failure_reason = ?,
            raw_payload_json = COALESCE(?, raw_payload_json),
            updated_at = ?
        WHERE payment_id = ?
      `).run(providerPaymentId, String(reason || 'Payment failed'), rawPayload ? JSON.stringify(rawPayload) : null, now, payment.payment_id);
      logAudit({
        actorType,
        targetUserId: payment.user_id,
        action: 'PAYMENT_FAILED',
        details: { paymentId: payment.payment_id, providerOrderId: orderId, providerPaymentId, reason }
      });
      return formatPaymentRow(db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(payment.payment_id));
    });
  }

  function recordRefundByPaymentId({ providerPaymentId, refundId, refundAmountPaise, refundStatus, rawPayload = null }) {
    const now = new Date().toISOString();
    return withTransaction(() => {
      const payment = db.prepare('SELECT * FROM payments WHERE provider_payment_id = ?').get(providerPaymentId);
      if (!payment) return null;
      const totalRefunded = Math.max(Number(payment.refund_amount_paise || 0), Number(refundAmountPaise || 0));
      const fullRefund = totalRefunded >= Number(payment.amount_paise);
      const nextStatus = fullRefund ? 'refunded' : 'partially_refunded';

      db.prepare(`
        UPDATE payments
        SET payment_status = ?, refund_id = COALESCE(?, refund_id), refund_amount_paise = ?,
            refund_status = ?, raw_payload_json = COALESCE(?, raw_payload_json), updated_at = ?
        WHERE payment_id = ?
      `).run(
        nextStatus,
        refundId || null,
        totalRefunded,
        String(refundStatus || 'processed'),
        rawPayload ? JSON.stringify(rawPayload) : null,
        now,
        payment.payment_id
      );

      if (fullRefund && payment.subscription_id) {
        db.prepare(`
          UPDATE user_subscriptions
          SET status = 'revoked', revoked_at = ?, revoke_reason = 'Payment refunded', updated_at = ?
          WHERE subscription_id = ? AND status = 'active'
        `).run(now, now, payment.subscription_id);
      }

      logAudit({
        actorType: 'webhook',
        targetUserId: payment.user_id,
        action: 'PAYMENT_REFUNDED',
        details: {
          paymentId: payment.payment_id,
          providerPaymentId,
          refundId,
          refundAmountPaise: totalRefunded,
          fullRefund
        }
      });

      return formatPaymentRow(db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(payment.payment_id));
    });
  }

  function hasProcessedWebhook(eventId) {
    return Boolean(db.prepare('SELECT 1 FROM webhook_events WHERE event_id = ?').get(eventId));
  }

  function recordWebhookEvent({ eventId, provider = 'razorpay', eventType, providerOrderId = '', providerPaymentId = '', payload }) {
    db.prepare(`
      INSERT OR IGNORE INTO webhook_events (event_id, provider, event_type, provider_order_id, provider_payment_id, processed_at, payload_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      eventId,
      provider,
      String(eventType || ''),
      String(providerOrderId || ''),
      String(providerPaymentId || ''),
      new Date().toISOString(),
      JSON.stringify(payload || {})
    );
  }

  function grantComplimentarySubscription({ userId, planId, durationDays = null, reason, actorId = 'admin', nowMs = Date.now() }) {
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) throw new Error('A reason is required to grant complimentary access.');
    return withTransaction(() => {
      syncExpiredSubscriptions(userId, nowMs);
      const user = db.prepare('SELECT * FROM users WHERE user_id = ?').get(userId);
      if (!user) throw new Error('Student account not found.');
      const plan = db.prepare('SELECT * FROM subscription_plans WHERE plan_id = ?').get(planId);
      if (!plan || plan.is_free) throw new Error('Select a valid Premium plan to grant.');

      const days = durationDays !== null && durationDays !== undefined && Number(durationDays) > 0
        ? Math.round(Number(durationDays))
        : Number(plan.duration_days);
      if (!Number.isFinite(days) || days < 1) throw new Error('Duration must be at least 1 day.');

      const nowIso = new Date(nowMs).toISOString();
      const currentActive = db.prepare(`
        SELECT s.* FROM user_subscriptions s
        JOIN subscription_plans p ON p.plan_id = s.plan_id
        WHERE s.user_id = ? AND s.status = 'active' AND p.is_free = 0
        ORDER BY s.expiry_date DESC
        LIMIT 1
      `).get(userId);

      const baseMs = currentActive?.expiry_date && Date.parse(currentActive.expiry_date) > nowMs
        ? Date.parse(currentActive.expiry_date)
        : nowMs;
      const expiryIso = new Date(baseMs + days * DAY_MS).toISOString();

      if (currentActive) {
        db.prepare("UPDATE user_subscriptions SET status = 'superseded', updated_at = ? WHERE subscription_id = ?")
          .run(nowIso, currentActive.subscription_id);
      }

      const subscriptionId = crypto.randomUUID();
      db.prepare(`
        INSERT INTO user_subscriptions
          (subscription_id, user_id, plan_id, start_date, expiry_date, status, payment_reference, granted_by, grant_reason, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'active', 'COMPLIMENTARY', ?, ?, ?, ?)
      `).run(subscriptionId, userId, plan.plan_id, nowIso, expiryIso, actorId, cleanReason, nowIso, nowIso);

      logAudit({
        actorType: 'admin',
        actorId,
        targetUserId: userId,
        action: 'ADMIN_GRANT_SUBSCRIPTION',
        details: { subscriptionId, planId: plan.plan_id, durationDays: days, reason: cleanReason, expiryDate: expiryIso }
      });

      return formatSubscriptionRow(db.prepare(`
        SELECT s.*, p.plan_name, p.plan_code, p.price_inr, p.duration_days, p.features_json,
               u.name AS user_name, u.email AS user_email, u.mobile_number AS user_mobile
        FROM user_subscriptions s
        JOIN subscription_plans p ON p.plan_id = s.plan_id
        JOIN users u ON u.user_id = s.user_id
        WHERE s.subscription_id = ?
      `).get(subscriptionId));
    });
  }

  function revokeSubscription({ subscriptionId, reason, actorId = 'admin', nowMs = Date.now() }) {
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) throw new Error('A reason is required to revoke access.');
    return withTransaction(() => {
      const existing = db.prepare('SELECT * FROM user_subscriptions WHERE subscription_id = ?').get(subscriptionId);
      if (!existing) throw new Error('Subscription not found.');
      const nowIso = new Date(nowMs).toISOString();
      db.prepare(`
        UPDATE user_subscriptions
        SET status = 'revoked', revoked_at = ?, revoke_reason = ?, updated_at = ?
        WHERE subscription_id = ?
      `).run(nowIso, cleanReason, nowIso, subscriptionId);
      logAudit({
        actorType: 'admin',
        actorId,
        targetUserId: existing.user_id,
        action: 'ADMIN_REVOKE_SUBSCRIPTION',
        details: { subscriptionId, reason: cleanReason }
      });
      return formatSubscriptionRow(db.prepare(`
        SELECT s.*, p.plan_name, p.plan_code, p.price_inr, p.duration_days, p.features_json,
               u.name AS user_name, u.email AS user_email, u.mobile_number AS user_mobile
        FROM user_subscriptions s
        JOIN subscription_plans p ON p.plan_id = s.plan_id
        JOIN users u ON u.user_id = s.user_id
        WHERE s.subscription_id = ?
      `).get(subscriptionId));
    });
  }

  function listAdminSubscribers({ status = 'all', query = '', nowMs = Date.now() } = {}) {
    syncExpiredSubscriptions(null, nowMs);
    const q = String(query || '').trim().toLowerCase();
    const rows = db.prepare(`
      SELECT s.*, p.plan_name, p.plan_code, p.price_inr, p.duration_days, p.features_json,
             u.name AS user_name, u.email AS user_email, u.mobile_number AS user_mobile
      FROM user_subscriptions s
      JOIN subscription_plans p ON p.plan_id = s.plan_id
      JOIN users u ON u.user_id = s.user_id
      ORDER BY s.created_at DESC
    `).all().map(formatSubscriptionRow);

    return rows.filter(item => {
      if (status !== 'all' && item.status !== status) return false;
      if (!q) return true;
      return [
        item.userId,
        item.userName,
        item.userEmail,
        item.userMobile,
        item.subscriptionId,
        item.paymentReference,
        item.planName
      ].some(val => String(val || '').toLowerCase().includes(q));
    });
  }

  function listAdminUsers(query = '') {
    const q = String(query || '').trim().toLowerCase();
    const users = db.prepare('SELECT user_id, name, email, mobile_number, created_at FROM users ORDER BY created_at DESC').all();
    return users
      .filter(u => !q || [u.user_id, u.name, u.email, u.mobile_number].some(v => String(v || '').toLowerCase().includes(q)))
      .map(u => ({
        userId: u.user_id,
        name: u.name,
        email: u.email,
        mobile: u.mobile_number || '',
        createdAt: u.created_at,
        subscription: getUserSubscriptionSummary(u.user_id)
      }));
  }

  function listAdminPayments({ status = 'all', query = '' } = {}) {
    const q = String(query || '').trim().toLowerCase();
    const rows = db.prepare(`
      SELECT p.*, pl.plan_name, u.name AS user_name, u.email AS user_email
      FROM payments p
      JOIN subscription_plans pl ON pl.plan_id = p.plan_id
      JOIN users u ON u.user_id = p.user_id
      ORDER BY p.created_at DESC
    `).all().map(formatPaymentRow);

    return rows.filter(item => {
      if (status !== 'all' && item.paymentStatus !== status) return false;
      if (!q) return true;
      return [
        item.userId,
        item.userName,
        item.userEmail,
        item.paymentId,
        item.providerOrderId,
        item.providerPaymentId,
        item.refundId
      ].some(val => String(val || '').toLowerCase().includes(q));
    });
  }

  function listAuditLogs(limit = 100) {
    return db.prepare(`
      SELECT l.*, u.name AS target_user_name, u.email AS target_user_email
      FROM subscription_audit_logs l
      LEFT JOIN users u ON u.user_id = l.target_user_id
      ORDER BY l.created_at DESC
      LIMIT ?
    `).all(Math.max(1, Math.min(500, Number(limit) || 100))).map(row => ({
      logId: row.log_id,
      actorType: row.actor_type,
      actorId: row.actor_id || '',
      targetUserId: row.target_user_id || '',
      targetUserName: row.target_user_name || '',
      targetUserEmail: row.target_user_email || '',
      action: row.action,
      details: safeParseJson(row.details_json, {}),
      createdAt: row.created_at
    }));
  }

  function saveStudentFeedback({ userId, studentName, studentEmail = '', rating, category = 'general', message = '' }) {
    const cleanRating = Math.round(Number(rating));
    if (!Number.isInteger(cleanRating) || cleanRating < 1 || cleanRating > 5) {
      throw new Error('Please choose a rating between 1 and 5 stars.');
    }
    const cleanMessage = String(message || '').trim().slice(0, 1000);
    const cleanCategory = String(category || 'general').trim().slice(0, 48) || 'general';
    const feedbackId = `fb-${crypto.randomUUID().slice(0, 12)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO student_feedback
        (feedback_id, user_id, student_name, student_email, rating, category, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      feedbackId,
      String(userId),
      String(studentName || 'Student').trim(),
      String(studentEmail || '').trim().toLowerCase(),
      cleanRating,
      cleanCategory,
      cleanMessage,
      createdAt
    );
    return {
      feedbackId,
      userId: String(userId),
      studentName: String(studentName || 'Student').trim(),
      studentEmail: String(studentEmail || '').trim().toLowerCase(),
      rating: cleanRating,
      category: cleanCategory,
      message: cleanMessage,
      createdAt
    };
  }

  function listStudentFeedback({ userId = '', limit = 25 } = {}) {
    const max = Math.max(1, Math.min(100, Number(limit) || 25));
    const rows = userId
      ? db.prepare('SELECT * FROM student_feedback WHERE user_id = ? ORDER BY created_at DESC LIMIT ?').all(String(userId), max)
      : db.prepare('SELECT * FROM student_feedback ORDER BY created_at DESC LIMIT ?').all(max);
    return rows.map(r => ({
      feedbackId: r.feedback_id,
      userId: r.user_id,
      studentName: r.student_name,
      studentEmail: r.student_email,
      rating: Number(r.rating),
      category: r.category,
      message: r.message,
      createdAt: r.created_at
    }));
  }

  return {
    db,
    dbPath,
    runMigration,
    withTransaction,
    syncUser,
    syncUsersFromList,
    saveStudentFeedback,
    listStudentFeedback,
    listPlans,
    getPlanById,
    createOrUpdatePlan,
    syncTestsFromQuestions,
    listTests,
    getTestByClassAndSubject,
    updateTestAccess,
    syncExpiredSubscriptions,
    getUserSubscriptionSummary,
    createPendingOrderPayment,
    getPaymentByOrderId,
    getUserPayments,
    activateSubscriptionForPayment,
    markPaymentPending,
    markPaymentFailed,
    recordRefundByPaymentId,
    hasProcessedWebhook,
    recordWebhookEvent,
    grantComplimentarySubscription,
    revokeSubscription,
    listAdminSubscribers,
    listAdminUsers,
    listAdminPayments,
    listAuditLogs,
    logAudit,
    setMutationListener
  };
}
