import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { createSubscriptionStore } from './subscriptionDb.js';
import {
  getRazorpayConfig,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  createRazorpayOrder,
  fetchRazorpayPayment
} from './razorpayClient.js';
import { createAdminStore } from './adminDb.js';
import { createTursoSync } from './tursoSync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
for (const envPath of [path.join(__dirname, '..', '.env'), path.join(__dirname, '.env')]) {
  if (!fs.existsSync(envPath)) continue;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = val;
  }
}
const DEFAULT_DATA = path.join(__dirname, 'data');
const DATA = path.resolve(process.env.DATA_DIR || DEFAULT_DATA);
const QUESTIONS_FILE = path.join(DATA, 'questions.xlsx');
const USERS_FILE = path.join(DATA, 'users.json');
const RESULTS_FILE = path.join(DATA, 'results.xlsx');
const ACCOUNTS_FILE = path.join(DATA, 'accounts.xlsx');
const PERFORMANCE_CONFIG_FILE = path.join(DATA, 'performance-config.json');
const BOOKMARKS_FILE = path.join(DATA, 'bookmarks.json');
const ATTEMPT_REVIEWS_FILE = path.join(DATA, 'attempt-reviews.json');
const DEFAULT_PERFORMANCE_CONFIG = {
  examNameTemplate: '{subject} Exam',
  thresholds: [
    { minPercentage: 90, label: 'Excellent', message: 'Wonderful work! You showed an amazing understanding of this topic.' },
    { minPercentage: 75, label: 'Very Good', message: 'Great job! Your focus and effort really paid off.' },
    { minPercentage: 60, label: 'Good', message: 'Nice work! You are doing well and learning steadily.' },
    { minPercentage: 40, label: 'Keep Practicing', message: 'Good try! A little more practice will make this even easier.' },
    { minPercentage: 0, label: 'Needs More Practice', message: 'Great effort for trying! Every practice helps you learn and grow.' }
  ]
};
const ACCOUNT_SHEETS = {
  Registrations: ['StudentId','FullName','Email','Mobile','RegisteredAt'],
  LoginHistory: ['StudentId','FullName','Email','Mobile','LoggedInAt']
};
fs.mkdirSync(DATA, { recursive:true });
if (DATA !== DEFAULT_DATA) {
  for (const fileName of ['accounts.xlsx', 'questions.xlsx', 'results.xlsx', 'users.json', 'performance-config.json', 'bookmarks.json', 'attempt-reviews.json']) {
    const source = path.join(DEFAULT_DATA, fileName);
    const destination = path.join(DATA, fileName);
    if (!fs.existsSync(destination) && fs.existsSync(source)) fs.copyFileSync(source, destination);
  }
}
// const PORT = 3001;
const PORT = process.env.PORT || 3001;
const app = express();
app.use(cors());
app.use((_req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.use(express.json({
  limit: '15mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));

const adminSessions = new Map();
const sessions = new Map();
const tursoSync = createTursoSync({
  dataDir: DATA,
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN
});
await tursoSync.hydrateAll({
  studentSessionsMap: sessions,
  adminSessionsMap: adminSessions
});

function attachSessionSync(map, kind) {
  const rawSet = map.set.bind(map);
  const rawDelete = map.delete.bind(map);
  map.set = function wrappedSet(key, value) {
    const out = rawSet(key, value);
    tursoSync.markSessionsDirty(kind);
    return out;
  };
  map.delete = function wrappedDelete(key) {
    const had = rawDelete(key);
    if (had) tursoSync.markSessionsDirty(kind);
    return had;
  };
}
attachSessionSync(sessions, 'student');
attachSessionSync(adminSessions, 'admin');

app.use('/api', (req, res, next) => {
  if (tursoSync.enabled) {
    res.on('finish', () => {
      if (tursoSync.hasDirty()) {
        tursoSync.flush().catch(err => console.error('[turso] Background flush failed:', err?.message || err));
      }
    });
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    persistence: tursoSync.enabled ? 'turso' : 'local',
    turso: tursoSync.getStatus()
  });
});

if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');
if (!fs.existsSync(BOOKMARKS_FILE)) fs.writeFileSync(BOOKMARKS_FILE, '{}');
if (!fs.existsSync(ATTEMPT_REVIEWS_FILE)) fs.writeFileSync(ATTEMPT_REVIEWS_FILE, '{}');
const subscriptionStore = createSubscriptionStore(DATA);
tursoSync.attachDb(subscriptionStore.db);
subscriptionStore.setMutationListener(() => tursoSync.markFileDirty('olympiq.db'));
try {
  subscriptionStore.syncUsersFromList(JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')));
} catch {}
const adminStore = createAdminStore(subscriptionStore);
const otpSessions = new Map();
const issuedAttempts = new Map();

function pruneIssuedAttempts() {
  if (issuedAttempts.size < 500) return;
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [id, entry] of issuedAttempts.entries()) {
    if (entry.startedAt < cutoff) issuedAttempts.delete(id);
  }
}

function prepareAttemptQuestions(testMeta, rawQuestions) {
  let ordered = [...rawQuestions];
  if (testMeta?.randomizeQuestions !== false) {
    ordered = ordered.sort(() => Math.random() - 0.5);
  }
  const letters = ['A', 'B', 'C', 'D'];
  return ordered.map(q => {
    const baseOptions = {
      A: String(q.options?.A ?? q.optionA ?? ''),
      B: String(q.options?.B ?? q.optionB ?? ''),
      C: String(q.options?.C ?? q.optionC ?? ''),
      D: String(q.options?.D ?? q.optionD ?? '')
    };
    const rawAnswer = String(q.correctAnswer ?? q.answer ?? '').trim().toUpperCase();
    const answerLetters = rawAnswer.split(/[\s,;]+/).filter(l => letters.includes(l));

    let finalOptions = baseOptions;
    let finalAnswer = answerLetters.join(',') || 'A';

    if (testMeta?.randomizeOptions) {
      const entries = letters.map(l => ({ origLetter: l, text: baseOptions[l], isCorrect: answerLetters.includes(l) }));
      entries.sort(() => Math.random() - 0.5);
      finalOptions = {};
      const nextCorrect = [];
      entries.forEach((entry, idx) => {
        const newLetter = letters[idx];
        finalOptions[newLetter] = entry.text;
        if (entry.isCorrect) nextCorrect.push(newLetter);
      });
      finalAnswer = nextCorrect.sort().join(',') || 'A';
    }

    const qMarks = testMeta?.marksPerQuestion !== null && testMeta?.marksPerQuestion !== undefined
      ? Number(testMeta.marksPerQuestion)
      : Number(q.marks || 1);
    const qNeg = Number(q.negativeMarks || 0) > 0
      ? Number(q.negativeMarks)
      : Number(testMeta?.negativeMarks || 0);

    return {
      id: String(q.questionId || q.id),
      questionId: String(q.questionId || q.id),
      classNumber: Number(q.classNumber),
      olympiad: String(q.olympiad || testMeta?.olympiad || ''),
      subject: String(q.subject || testMeta?.subject || ''),
      chapter: String(q.chapter || ''),
      topic: String(q.topic || ''),
      questionType: String(q.questionType || 'single_mcq'),
      question: String(q.questionText || q.question || ''),
      options: finalOptions,
      answer: finalAnswer,
      explanation: String(q.explanation || ''),
      marks: qMarks,
      negativeMarks: qNeg,
      imageUrl: String(q.imageUrl || ''),
      diagramUrl: String(q.diagramUrl || '')
    };
  });
}

function getAllQuestionsUnified() {
  const dbQuestions = adminStore.listQuestions({ publicationStatus: '', limit: 10000 }).questions;
  if (dbQuestions.length) return dbQuestions;
  try {
    return readQuestions();
  } catch {
    return [];
  }
}

function normalizeAnswerSelection(rawSelected, questionType = 'single_mcq') {
  const raw = String(rawSelected || '').trim().toUpperCase();
  if (!raw) return '';
  if (questionType === 'multi_mcq') {
    const parts = [...new Set(raw.split(/[\s,;]+/).filter(l => ['A', 'B', 'C', 'D'].includes(l)))].sort();
    return parts.join(',');
  }
  return ['A', 'B', 'C', 'D'].includes(raw) ? raw : '';
}

function resolveAuthoritativeSubmission({ allQuestions, snapshotQuestions = null, classNumber, subject, answers }) {
  const examQuestions = Array.isArray(snapshotQuestions) && snapshotQuestions.length
    ? snapshotQuestions
    : allQuestions.filter(
        q => Number(q.classNumber) === Number(classNumber) && String(q.subject || '').trim().toLowerCase() === String(subject || '').trim().toLowerCase()
      );
  if (!examQuestions.length) return { error: 'No questions are available for this selection.', status: 404 };

  const byId = new Map(examQuestions.map(q => [String(q.id || q.questionId), q]));
  const selectedById = new Map();
  const orderedIds = [];

  for (const item of answers) {
    const qId = String(item?.questionId || '').trim();
    if (!qId || !byId.has(qId) || selectedById.has(qId)) continue;
    const qObj = byId.get(qId);
    const validSelected = normalizeAnswerSelection(item?.selected, qObj.questionType);
    selectedById.set(qId, validSelected);
    orderedIds.push(qId);
  }

  // Append any omitted questions from the authoritative exam as unattempted so partial submissions cannot inflate percentages.
  for (const q of examQuestions) {
    const id = String(q.id || q.questionId);
    if (!selectedById.has(id)) {
      selectedById.set(id, '');
      orderedIds.push(id);
    }
  }

  return {
    submitted: orderedIds.map(id => ({ q: byId.get(id), selected: selectedById.get(id) || '' }))
  };
}

function hasStudentSubmittedQuestion(studentId, question) {
  if (!question) return false;
  const targetId = String(question.questionId || question.id || '');
  const snapshots = readJsonObjectFile(ATTEMPT_REVIEWS_FILE)[studentId];
  if (snapshots && typeof snapshots === 'object') {
    for (const snap of Object.values(snapshots)) {
      if (Array.isArray(snap?.review) && snap.review.some(item => String(item.questionId) === targetId)) {
        return true;
      }
    }
  }
  return readResults().some(row =>
    String(row.StudentId) === studentId &&
    parseClass(row.Class) === Number(question.classNumber) &&
    String(row.Subject || '').trim().toLowerCase() === String(question.subject || '').toLowerCase()
  );
}

function readUsers() { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); }
function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  tursoSync.markFileDirty('users.json');
}
function readJsonObjectFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return {};
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
function writeJsonObjectFile(filePath, map) {
  fs.writeFileSync(filePath, JSON.stringify(map, null, 2));
  tursoSync.markFileDirty(path.basename(filePath));
}
function saveAttemptSnapshot(studentId, result, review) {
  const map = readJsonObjectFile(ATTEMPT_REVIEWS_FILE);
  const studentAttempts = map[studentId] && typeof map[studentId] === 'object' ? map[studentId] : {};
  studentAttempts[result.attemptId] = { result, review };
  map[studentId] = studentAttempts;
  writeJsonObjectFile(ATTEMPT_REVIEWS_FILE, map);
}
function getAttemptSnapshot(studentId, attemptId) {
  const map = readJsonObjectFile(ATTEMPT_REVIEWS_FILE);
  return map[studentId]?.[attemptId] || null;
}
function toPracticeItem(q, extra = {}) {
  return {
    questionId: q.id,
    classNumber: q.classNumber,
    subject: q.subject,
    chapter: q.chapter || '',
    question: q.question,
    options: q.options,
    correctOption: q.answer,
    correctAnswer: `${q.answer}. ${q.options[q.answer]}`,
    explanation: q.explanation || `The correct answer is Option ${q.answer}: ${q.options[q.answer]}.`,
    marks: q.marks || 1,
    ...extra
  };
}
function getStudentBookmarks(studentId) {
  const map = readJsonObjectFile(BOOKMARKS_FILE);
  const saved = Array.isArray(map[studentId]) ? map[studentId] : [];
  const allQuestions = readQuestions();
  const byId = new Map(allQuestions.map(q => [q.id, q]));
  return saved.map(entry => {
    const live = byId.get(String(entry.questionId));
    if (live) return toPracticeItem(live, { bookmarkedAt: entry.bookmarkedAt || '' });
    return entry;
  });
}
function indiaTimestamp(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone:'Asia/Kolkata',
    year:'numeric',
    month:'2-digit',
    day:'2-digit',
    hour:'2-digit',
    minute:'2-digit',
    second:'2-digit',
    hour12:true
  }).format(date);
}
function readResults() {
  if (!fs.existsSync(RESULTS_FILE)) return [];
  const wb = XLSX.readFile(RESULTS_FILE);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return sheet ? XLSX.utils.sheet_to_json(sheet, { defval: '' }) : [];
}
function loadAccountsWorkbook() {
  const exists = fs.existsSync(ACCOUNTS_FILE);
  const workbook = exists ? XLSX.readFile(ACCOUNTS_FILE) : XLSX.utils.book_new();
  let changed = !exists;
  for (const [sheetName, headers] of Object.entries(ACCOUNT_SHEETS)) {
    if (!workbook.Sheets[sheetName]) {
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([headers]), sheetName);
      changed = true;
      continue;
    }
    const worksheet = workbook.Sheets[sheetName];
    const headerRow = XLSX.utils.sheet_to_json(worksheet, { header:1, defval:'' })[0] || [];
    let appendAt = headerRow.reduce((last, header, index) => header ? index + 1 : last, 0);
    for (const header of headers) {
      if (headerRow.includes(header)) continue;
      XLSX.utils.sheet_add_aoa(worksheet, [[header]], { origin:{ r:0, c:appendAt } });
      headerRow[appendAt] = header;
      appendAt++;
      changed = true;
    }
  }
  return { workbook, changed };
}
function appendAccountRecord(sheetName, record) {
  const { workbook } = loadAccountsWorkbook();
  const worksheet = workbook.Sheets[sheetName];
  const headers = (XLSX.utils.sheet_to_json(worksheet, { header:1, defval:'' })[0] || []).filter(Boolean);
  XLSX.utils.sheet_add_json(worksheet, [record], {
    header:headers,
    skipHeader:true,
    origin:-1
  });
  XLSX.writeFile(workbook, ACCOUNTS_FILE);
  tursoSync.markFileDirty('accounts.xlsx');
}
function localizeExistingAccountTimestamps(worksheet, timestampHeader) {
  const rows = XLSX.utils.sheet_to_json(worksheet, { header:1, defval:'' });
  const headers = rows[0] || [];
  const timestampColumn = headers.indexOf(timestampHeader);
  const mobileColumn = headers.indexOf('Mobile');
  if (timestampColumn < 0 || mobileColumn < 0) return false;
  let changed = false;
  rows.slice(1).forEach((row, index) => {
    const timestamp = row[timestampColumn];
    const mobile = row[mobileColumn];
    const timestampAddress = XLSX.utils.encode_cell({ r:index + 1, c:timestampColumn });
    const mobileAddress = XLSX.utils.encode_cell({ r:index + 1, c:mobileColumn });
    const timestampText = typeof timestamp === 'string' ? timestamp : '';
    const isoTimestamp = /^\d{4}-\d{2}-\d{2}T.*Z$/.test(timestampText);
    const mobileDigits = String(timestamp ?? '').replace(/\D/g, '');
    const mobileWasSavedAsTimestamp = /^\d{10}$/.test(mobileDigits) &&
      typeof mobile === 'string' &&
      (/^\d{4}-\d{2}-\d{2}T.*Z$/.test(mobile) || /^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2} [ap]m$/i.test(mobile));

    if (mobileWasSavedAsTimestamp) {
      const date = /^\d{4}-\d{2}-\d{2}T.*Z$/.test(mobile) ? new Date(mobile) : null;
      worksheet[timestampAddress] = {
        t:'s',
        v:date && !Number.isNaN(date.getTime()) ? indiaTimestamp(date) : mobile
      };
      worksheet[mobileAddress] = { t:'s', v:mobileDigits };
      changed = true;
    } else if (isoTimestamp) {
      const date = new Date(timestampText);
      if (Number.isNaN(date.getTime())) return;
      worksheet[timestampAddress] = { t:'s', v:indiaTimestamp(date) };
      changed = true;
    }
  });
  return changed;
}
function initializeAccountsWorkbook() {
  const { workbook, changed:created } = loadAccountsWorkbook();
  const worksheet = workbook.Sheets.Registrations;
  const registeredIds = new Set(XLSX.utils.sheet_to_json(worksheet, { defval:'' }).map(row => String(row.StudentId)));
  let changed = created;
  if (localizeExistingAccountTimestamps(worksheet, 'RegisteredAt')) changed = true;
  if (localizeExistingAccountTimestamps(workbook.Sheets.LoginHistory, 'LoggedInAt')) changed = true;
  readUsers().forEach(student => {
    if (registeredIds.has(student.id)) return;
    XLSX.utils.sheet_add_json(worksheet, [{
      StudentId:student.id,
      FullName:student.name,
      Email:student.email,
      Mobile:student.mobile || '',
      RegisteredAt:student.registeredAt ? indiaTimestamp(new Date(student.registeredAt)) : ''
    }], { header:ACCOUNT_SHEETS.Registrations, skipHeader:true, origin:-1 });
    registeredIds.add(student.id);
    changed = true;
  });
  if (changed) {
    XLSX.writeFile(workbook, ACCOUNTS_FILE);
    tursoSync.markFileDirty('accounts.xlsx');
  }
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  if (!stored || !String(stored).includes(':')) return false;
  const [salt, original] = String(stored).split(':');
  if (!salt || !original) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(actual, Buffer.from(original, 'hex'));
}
function normalizeMobile(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  return /^\d{10}$/.test(digits) ? digits : '';
}
async function sendSms(mobile, message) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (sid && token && from) {
    const body = new URLSearchParams({ To:`+91${mobile}`, From:from, Body:message });
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method:'POST',
      headers:{
        Authorization:`Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type':'application/x-www-form-urlencoded'
      },
      body
    });
    if (!response.ok) throw new Error(`SMS provider rejected the request (${response.status})`);
  }
}
function parseClass(value) {
  const parsed = Number(String(value ?? '').trim().replace(/^class\s*/i, ''));
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 12 ? parsed : null;
}
function readQuestions() {
  if (!fs.existsSync(QUESTIONS_FILE)) throw new Error('Question bank missing. Put questions.xlsx inside server/data/.');
  const wb = XLSX.readFile(QUESTIONS_FILE);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  const required = ['Class','Subject','Question','Option A','Option B','Option C','Option D','Answer'];
  if (!rows.length) return [];
  const missing = required.filter(k => !(k in rows[0]));
  if (missing.length) throw new Error(`Question Excel is missing columns: ${missing.join(', ')}`);
  return rows.map((r, i) => {
    const classNumber = parseClass(r.Class);
    if (classNumber === null) throw new Error(`Invalid class in Excel row ${i + 2}; use a number from 1 to 10.`);
    const answer = String(r.Answer).trim().toUpperCase();
    if (!['A','B','C','D'].includes(answer)) throw new Error(`Invalid answer in Excel row ${i + 2}; use A, B, C or D.`);
    return {
      id: String(i + 1),
      classNumber,
      subject: String(r.Subject).trim(),
      chapter: String(r.Chapter ?? r.chapter ?? '').trim(),
      olympiad: String(r.Olympiad ?? r.olympiad ?? '').trim(),
      testId: String(r.TestId ?? r.testId ?? '').trim(),
      testName: String(r.TestName ?? r.testName ?? '').trim(),
      accessType: String(r.AccessType ?? r.accessType ?? '').trim().toLowerCase() === 'premium' ? 'premium' : 'free',
      durationMinutes: Number(r.Duration ?? r.duration ?? r.DurationMinutes ?? 5) || 5,
      publishedStatus: !['draft', 'false', '0'].includes(String(r.Published ?? r.published ?? '').trim().toLowerCase()),
      question: String(r.Question).trim(),
      options: { A:String(r['Option A']), B:String(r['Option B']), C:String(r['Option C']), D:String(r['Option D']) },
      answer,
      explanation: String(r.Explanation ?? r.explanation ?? '').trim(),
      marks: Number(r.Marks || 1)
    };
  });
}
function getOptionalStudent(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const userId = sessions.get(token);
  if (!userId) return null;
  return readUsers().find(u => u.id === userId) || null;
}
function syncTestsCatalog() {
  try {
    adminStore.syncAllQuestionBankPracticeSets?.();
    return adminStore.listMockTests({ includeUnpublished: true });
  } catch {
    return [];
  }
}
function syncQuestionBankWorkbooksInDir(targetDir, { force = false } = {}) {
  const summaries = [];
  if (!fs.existsSync(targetDir)) return summaries;
  const skipNames = new Set(['accounts.xlsx', 'results.xlsx']);
  const files = fs.readdirSync(targetDir)
    .filter(name => /\.xlsx$/i.test(name) && !name.startsWith('~$') && !skipNames.has(name.toLowerCase()) && !/template/i.test(name))
    .sort((a, b) => a.localeCompare(b));
  for (const filename of files) {
    try {
      const fullPath = path.join(targetDir, filename);
      const fileBuf = fs.readFileSync(fullPath);
      const contentHash = crypto.createHash('sha1').update(fileBuf).digest('hex');
      const wb = XLSX.read(fileBuf, { type: 'buffer' });
      const sheetName = wb.SheetNames.find(n => /^questionbank$/i.test(n) || /^questions$/i.test(n)) || wb.SheetNames[0];
      if (!sheetName) continue;
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
      if (!rows.length) continue;
      const sampleKeys = Object.keys(rows[0]).map(k => k.toLowerCase());
      if (!sampleKeys.includes('question_text') && !sampleKeys.includes('question')) continue;
      const summary = adminStore.bootstrapFromWorkbookRows({ filename, rows, contentHash, force });
      summaries.push(summary);
    } catch (err) {
      summaries.push({ filename, error: err.message });
    }
  }
  return summaries;
}

try {
  if (DATA !== DEFAULT_DATA && fs.existsSync(path.join(DEFAULT_DATA, 'questions.xlsx'))) {
    fs.copyFileSync(path.join(DEFAULT_DATA, 'questions.xlsx'), path.join(DATA, 'questions.xlsx'));
  }
} catch {}
try {
  const starterQuestions = fs.existsSync(QUESTIONS_FILE) ? readQuestions() : [];
  adminStore.bootstrapFromLegacyQuestions(starterQuestions);
} catch {}
try {
  syncQuestionBankWorkbooksInDir(DATA);
} catch {}
try {
  const starterResults = fs.existsSync(RESULTS_FILE) ? readResults() : [];
  adminStore.bootstrapLegacyResults(starterResults, readJsonObjectFile(ATTEMPT_REVIEWS_FILE));
} catch {}
syncTestsCatalog();
if (tursoSync.enabled && tursoSync.hasDirty()) {
  try { await tursoSync.flush(); } catch {}
}
function auth(req,res,next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i,'');
  const userId = sessions.get(token);
  if (!userId) return res.status(401).json({ error:'Please login again.' });
  const student = readUsers().find(u => u.id === userId);
  if (!student) return res.status(401).json({ error:'Student account not found.' });
  req.student = student; next();
}
function gradeFor(percent) {
  if (percent >= 90) return 'A+';
  if (percent >= 80) return 'A';
  if (percent >= 70) return 'B+';
  if (percent >= 60) return 'B';
  if (percent >= 50) return 'C';
  if (percent >= 40) return 'D';
  return 'Keep practicing';
}
function cloneDefaultPerformanceConfig() {
  return {
    examNameTemplate: DEFAULT_PERFORMANCE_CONFIG.examNameTemplate,
    thresholds: DEFAULT_PERFORMANCE_CONFIG.thresholds.map(item => ({ ...item }))
  };
}
function normalizePerformanceConfig(raw, strict = false) {
  if (!raw || typeof raw !== 'object') {
    if (strict) throw new Error('Configuration must be an object.');
    return cloneDefaultPerformanceConfig();
  }
  const examNameTemplate = typeof raw.examNameTemplate === 'string' && raw.examNameTemplate.trim()
    ? raw.examNameTemplate.trim()
    : DEFAULT_PERFORMANCE_CONFIG.examNameTemplate;
  if (!Array.isArray(raw.thresholds) || !raw.thresholds.length) {
    if (strict) throw new Error('Provide at least one performance threshold.');
    return { examNameTemplate, thresholds: cloneDefaultPerformanceConfig().thresholds };
  }
  const seen = new Set();
  const normalized = [];
  for (const item of raw.thresholds) {
    const minPercentage = Number(item?.minPercentage);
    const label = String(item?.label || '').trim();
    const message = String(item?.message || '').trim();
    if (!Number.isFinite(minPercentage) || minPercentage < 0 || minPercentage > 100) {
      if (strict) throw new Error('Each threshold percentage must be a number between 0 and 100.');
      continue;
    }
    if (!label) {
      if (strict) throw new Error('Each performance threshold must have a label.');
      continue;
    }
    if (seen.has(minPercentage)) {
      if (strict) throw new Error(`Duplicate threshold percentage: ${minPercentage}%.`);
      continue;
    }
    seen.add(minPercentage);
    normalized.push({ minPercentage, label, message });
  }
  if (!normalized.length) {
    if (strict) throw new Error('Provide at least one valid performance threshold.');
    return { examNameTemplate, thresholds: cloneDefaultPerformanceConfig().thresholds };
  }
  normalized.sort((a, b) => b.minPercentage - a.minPercentage);
  if (!seen.has(0)) {
    const floorDefault = DEFAULT_PERFORMANCE_CONFIG.thresholds.find(t => t.minPercentage === 0);
    normalized.push({ ...floorDefault });
  }
  return { examNameTemplate, thresholds: normalized };
}
function readPerformanceConfig() {
  if (!fs.existsSync(PERFORMANCE_CONFIG_FILE)) {
    const defaults = cloneDefaultPerformanceConfig();
    fs.writeFileSync(PERFORMANCE_CONFIG_FILE, JSON.stringify(defaults, null, 2));
    tursoSync.markFileDirty('performance-config.json');
    return defaults;
  }
  try {
    return normalizePerformanceConfig(JSON.parse(fs.readFileSync(PERFORMANCE_CONFIG_FILE, 'utf8')), false);
  } catch {
    return cloneDefaultPerformanceConfig();
  }
}
function writePerformanceConfig(raw) {
  const normalized = normalizePerformanceConfig(raw, true);
  fs.writeFileSync(PERFORMANCE_CONFIG_FILE, JSON.stringify(normalized, null, 2));
  tursoSync.markFileDirty('performance-config.json');
  return normalized;
}
function performanceFor(percentage, config = readPerformanceConfig()) {
  const matched = config.thresholds.find(t => percentage >= t.minPercentage)
    || config.thresholds[config.thresholds.length - 1];
  return {
    label: matched?.label || 'Keep Practicing',
    message: matched?.message || 'Great effort for trying! Every practice helps you learn and grow.'
  };
}
function formatExamName(subject, classNumber, template = DEFAULT_PERFORMANCE_CONFIG.examNameTemplate) {
  return String(template || '{subject} Exam')
    .replace(/\{subject\}/gi, subject)
    .replace(/\{class\}/gi, String(classNumber));
}
function formatDuration(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined) return 'Not recorded';
  const parsed = Number(totalSeconds);
  if (!Number.isFinite(parsed) || parsed < 0) return 'Not recorded';
  const secs = Math.round(parsed);
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const rem = secs % 60;
  if (hours > 0) return `${hours}h ${mins}m ${rem}s`;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}
function formatAverageSeconds(seconds) {
  if (seconds === null || seconds === undefined) return 'Not recorded';
  const parsed = Number(seconds);
  if (!Number.isFinite(parsed) || parsed < 0) return 'Not recorded';
  if (parsed < 60) {
    const rounded = Number(parsed.toFixed(1));
    return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}s`;
  }
  return formatDuration(Math.round(parsed));
}
function summarizeQuestionGroups(submitted, getGroupName) {
  const groups = new Map();
  for (const item of submitted) {
    const name = String(getGroupName(item) || '').trim();
    if (!name) continue;
    const entry = groups.get(name) || {
      name,
      totalQuestions: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      unattempted: 0,
      marksObtained: 0,
      totalMarks: 0
    };
    const isAttempted = Boolean(item.selected);
    const expectedAnswer = normalizeAnswerSelection(item.q.answer || item.q.correctAnswer, item.q.questionType);
    const isCorrect = isAttempted && item.selected === expectedAnswer;
    const negMarks = Number(item.q.negativeMarks || 0);
    entry.totalQuestions += 1;
    if (isAttempted) entry.attempted += 1;
    else entry.unattempted += 1;
    if (isCorrect) entry.correct += 1;
    else if (isAttempted) entry.wrong += 1;
    entry.totalMarks += Number(item.q.marks || 1);
    if (isCorrect) entry.marksObtained += Number(item.q.marks || 1);
    else if (isAttempted && negMarks > 0) entry.marksObtained -= negMarks;
    groups.set(name, entry);
  }
  return Array.from(groups.values()).map(entry => ({
    ...entry,
    percentage: entry.totalMarks ? Number((entry.marksObtained / entry.totalMarks * 100).toFixed(1)) : 0,
    accuracy: entry.attempted ? Number((entry.correct / entry.attempted * 100).toFixed(1)) : 0,
    correctAnswerRate: entry.totalQuestions ? Number((entry.correct / entry.totalQuestions * 100).toFixed(1)) : 0
  }));
}
function buildExamSummary({
  attemptId,
  studentName,
  subject,
  classNumber,
  olympiad = '',
  testId = '',
  examName: customExamName = '',
  showExplanationAfterSubmit = true,
  submitted,
  timeTakenSeconds,
  submittedAt = new Date().toISOString()
}) {
  const config = readPerformanceConfig();
  const resolvedAttemptId = String(attemptId || '').trim() || crypto.randomUUID();
  const totalQuestions = submitted.length;
  const totalMarks = Number(submitted.reduce((sum, item) => sum + Number(item.q.marks || 1), 0).toFixed(2));
  let rawMarksObtained = 0;
  let negativeDeducted = 0;
  let correct = 0;
  let attempted = 0;

  for (const item of submitted) {
    const validSelected = normalizeAnswerSelection(item.selected, item.q.questionType);
    const expected = normalizeAnswerSelection(item.q.answer || item.q.correctAnswer, item.q.questionType);
    const isAttempted = Boolean(validSelected);
    const isCorrect = isAttempted && validSelected === expected;
    const maxM = Number(item.q.marks || 1);
    const negM = Number(item.q.negativeMarks || 0);
    if (isAttempted) attempted += 1;
    if (isCorrect) {
      correct += 1;
      rawMarksObtained += maxM;
    } else if (isAttempted && negM > 0) {
      rawMarksObtained -= negM;
      negativeDeducted += negM;
    }
  }

  const marksObtained = Number(rawMarksObtained.toFixed(2));
  negativeDeducted = Number(negativeDeducted.toFixed(2));
  const wrong = attempted - correct;
  const unattempted = totalQuestions - attempted;
  const percentage = totalMarks ? Number((marksObtained / totalMarks * 100).toFixed(2)) : 0;
  const clampedPct = Math.max(0, percentage);
  const accuracy = attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0;
  const correctAnswerRate = totalQuestions > 0 ? Number(((correct / totalQuestions) * 100).toFixed(1)) : 0;
  const performance = performanceFor(clampedPct, config);
  const sanitizedSeconds = Number.isFinite(Number(timeTakenSeconds)) && Number(timeTakenSeconds) >= 0
    ? Math.round(Number(timeTakenSeconds))
    : null;
  const timeTaken = formatDuration(sanitizedSeconds);
  const avgTimePerQuestionSeconds = sanitizedSeconds !== null && totalQuestions > 0
    ? Number((sanitizedSeconds / totalQuestions).toFixed(1))
    : null;
  const avgTimePerQuestion = formatAverageSeconds(avgTimePerQuestionSeconds);
  const subjectPerformance = summarizeQuestionGroups(submitted, item => item.q.subject);
  const chapterPerformance = summarizeQuestionGroups(submitted, item => item.q.chapter);
  const examName = customExamName || formatExamName(subject, classNumber, config.examNameTemplate);
  const testDate = indiaTimestamp(new Date(submittedAt));
  const result = {
    attemptId: resolvedAttemptId,
    testId,
    olympiad,
    studentName,
    examName,
    classNumber,
    subject,
    submittedAt,
    testDate,
    marksObtained,
    totalMarks,
    negativeDeducted,
    percentage,
    grade: gradeFor(clampedPct),
    performanceLabel: performance.label,
    performanceMessage: performance.message,
    correct,
    wrong,
    unattempted,
    attempted,
    totalQuestions,
    timeTakenSeconds: sanitizedSeconds,
    timeTaken,
    analytics: {
      overallPercentage: percentage,
      accuracy,
      correctAnswerRate,
      avgTimePerQuestionSeconds,
      avgTimePerQuestion,
      totalQuestions,
      attempted,
      correct,
      wrong,
      unattempted,
      marksObtained,
      totalMarks,
      negativeDeducted,
      subjectPerformance,
      chapterPerformance
    }
  };
  const review = submitted.map((item, idx) => {
    const validSelected = normalizeAnswerSelection(item.selected, item.q.questionType);
    const expected = normalizeAnswerSelection(item.q.answer || item.q.correctAnswer, item.q.questionType);
    const isCorrect = Boolean(validSelected) && validSelected === expected;
    const status = !validSelected ? 'unattempted' : isCorrect ? 'correct' : 'incorrect';
    const statusLabel = status === 'correct' ? 'Correct' : status === 'incorrect' ? 'Incorrect' : 'Unattempted';
    const negM = Number(item.q.negativeMarks || 0);
    const marksAwarded = isCorrect ? Number(item.q.marks || 1) : (validSelected && negM > 0 ? -negM : 0);
    const formatLetters = str => str.split(',').filter(Boolean).map(l => `${l}. ${item.q.options[l] || ''}`).join(' | ');
    const explanation = showExplanationAfterSubmit
      ? (item.q.explanation || `The correct answer is Option ${expected}: ${formatLetters(expected)}.`)
      : 'Detailed explanations are hidden for this test by administrator configuration.';
    return {
      questionId: String(item.q.id || item.q.questionId),
      questionNumber: idx + 1,
      questionType: item.q.questionType || 'single_mcq',
      imageUrl: item.q.imageUrl || '',
      diagramUrl: item.q.diagramUrl || '',
      question: item.q.question,
      options: item.q.options,
      selectedOption: validSelected || null,
      correctOption: expected,
      yourAnswer: validSelected ? formatLetters(validSelected) : 'Not attempted',
      correctAnswer: formatLetters(expected),
      status,
      statusLabel,
      explanation,
      marksAwarded: Number(marksAwarded.toFixed(2)),
      maxMarks: Number(item.q.marks || 1),
      negativeMarks: negM
    };
  });
  return { result, review, negativeDeducted };
}
function appendResult(row) {
  const wb = fs.existsSync(RESULTS_FILE) ? XLSX.readFile(RESULTS_FILE) : XLSX.utils.book_new();
  const rows = readResults();
  rows.push(row);
  const ws = XLSX.utils.json_to_sheet(rows);
  if (wb.SheetNames.length) wb.Sheets[wb.SheetNames[0]] = ws;
  else XLSX.utils.book_append_sheet(wb, ws, 'Results');
  let lastError;
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      XLSX.writeFile(wb, RESULTS_FILE);
      tursoSync.markFileDirty('results.xlsx');
      return;
    } catch(e) {
      lastError = e;
      if (e.code !== 'EBUSY' || attempt === 10) break;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
    }
  }
  throw new Error(`Could not save result because ${path.basename(RESULTS_FILE)} is open or locked. Close the Excel file and try submitting again. (${lastError?.code || lastError?.message || 'EBUSY'})`);
}

initializeAccountsWorkbook();
await tursoSync.seedMissingFiles({
  studentSessionsMap: sessions,
  adminSessionsMap: adminSessions
});
if (tursoSync.enabled && tursoSync.hasDirty()) {
  await tursoSync.flush();
}

app.post('/api/auth/register', (req,res) => {
  const { name, email, password, mobile } = req.body || {};
  const normalizedMobile = normalizeMobile(mobile);
  if (!name?.trim() || !email?.trim() || !password || password.length < 6 || !normalizedMobile)
    return res.status(400).json({ error:'Enter your name, valid 10-digit mobile number, email and a password of at least 6 characters.' });
  const users = readUsers();
  if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase()))
    return res.status(409).json({ error:'An account with this email already exists. Please login.' });
  if (users.some(u => normalizeMobile(u.mobile) === normalizedMobile))
    return res.status(409).json({ error:'An account with this mobile number already exists. Please login.' });
  const student = {
    id:crypto.randomUUID(),
    name:name.trim(),
    email:email.trim().toLowerCase(),
    mobile:normalizedMobile,
    passwordHash:hashPassword(password),
    registeredAt:new Date().toISOString()
  };
  const previousUsers = fs.readFileSync(USERS_FILE, 'utf8');
  users.push(student);
  try {
    writeUsers(users);
    appendAccountRecord('Registrations', {
      StudentId:student.id,
      FullName:student.name,
      Email:student.email,
      Mobile:student.mobile,
      RegisteredAt:indiaTimestamp(new Date(student.registeredAt))
    });
  } catch(e) {
    try {
      fs.writeFileSync(USERS_FILE, previousUsers);
    } catch(rollbackError) {
      return res.status(500).json({ error:`Could not save registration data (${e.message}); account rollback failed (${rollbackError.message}).` });
    }
    return res.status(500).json({ error:`Could not save registration data: ${e.message}` });
  }
  const token = crypto.randomBytes(32).toString('hex'); sessions.set(token, student.id);
  subscriptionStore.syncUser(student);
  res.json({ token, student: toPublicStudentPayload(student) });
});
async function verifyGoogleCredentials({ credential, accessToken }) {
  const expectedClientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  if (!expectedClientId) {
    const err = new Error('Google Sign-In is not configured on the server yet (missing GOOGLE_CLIENT_ID).');
    err.status = 503;
    throw err;
  }

  if (credential) {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(credential))}`);
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload.email) {
      const err = new Error('Google could not verify your sign-in token. Please try again.');
      err.status = 401;
      throw err;
    }
    if (String(payload.aud || '') !== expectedClientId) {
      const err = new Error('Google sign-in token audience mismatch.');
      err.status = 401;
      throw err;
    }
    const emailVerified = payload.email_verified === true || String(payload.email_verified).toLowerCase() === 'true';
    if (!emailVerified) {
      const err = new Error('Your Google account email must be verified before signing in.');
      err.status = 403;
      throw err;
    }
    return {
      sub: String(payload.sub || ''),
      email: String(payload.email).trim().toLowerCase(),
      name: String(payload.name || payload.email.split('@')[0] || 'Student').trim(),
      picture: String(payload.picture || '').trim()
    };
  }

  if (accessToken) {
    const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(String(accessToken))}`);
    const info = await infoRes.json().catch(() => ({}));
    const tokenAudience = String(info.aud || info.azp || '').trim();
    if (!infoRes.ok || tokenAudience !== expectedClientId) {
      const err = new Error('Google access token could not be verified for this application.');
      err.status = 401;
      throw err;
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${String(accessToken)}` }
    });
    const profile = await userRes.json().catch(() => ({}));
    if (!userRes.ok || !profile.email) {
      const err = new Error('Could not fetch verified Google profile.');
      err.status = 401;
      throw err;
    }
    const emailVerified = profile.email_verified === true || String(profile.email_verified).toLowerCase() === 'true';
    if (!emailVerified) {
      const err = new Error('Your Google account email must be verified before signing in.');
      err.status = 403;
      throw err;
    }
    return {
      sub: String(profile.sub || info.sub || ''),
      email: String(profile.email).trim().toLowerCase(),
      name: String(profile.name || profile.email.split('@')[0] || 'Student').trim(),
      picture: String(profile.picture || '').trim()
    };
  }

  const err = new Error('Missing Google sign-in token.');
  err.status = 400;
  throw err;
}

app.get('/api/auth/config', (_req, res) => {
  res.json({
    googleClientId: String(process.env.GOOGLE_CLIENT_ID || '').trim()
  });
});

app.post('/api/auth/google', async (req, res) => {
  try {
    const profile = await verifyGoogleCredentials(req.body || {});
    const users = readUsers();
    let student = users.find(u =>
      (profile.sub && u.googleSub === profile.sub) ||
      String(u.email || '').trim().toLowerCase() === profile.email
    );
    const previousUsers = fs.readFileSync(USERS_FILE, 'utf8');

    if (student) {
      let changed = false;
      if (profile.sub && student.googleSub !== profile.sub) {
        student.googleSub = profile.sub;
        changed = true;
      }
      if (!student.name && profile.name) {
        student.name = profile.name;
        changed = true;
      }
      if (profile.picture && student.avatarUrl !== profile.picture) {
        student.avatarUrl = profile.picture;
        changed = true;
      }
      if (!student.authProvider) {
        student.authProvider = 'google';
        changed = true;
      }
      try {
        if (changed) writeUsers(users);
        appendAccountRecord('LoginHistory', {
          StudentId: student.id,
          FullName: student.name,
          Email: student.email,
          Mobile: student.mobile || '',
          LoggedInAt: indiaTimestamp()
        });
      } catch (e) {
        try { fs.writeFileSync(USERS_FILE, previousUsers); } catch {}
        return res.status(500).json({ error: `Could not save Google login data: ${e.message}` });
      }
    } else {
      student = {
        id: crypto.randomUUID(),
        name: profile.name,
        email: profile.email,
        mobile: '',
        passwordHash: '',
        authProvider: 'google',
        googleSub: profile.sub,
        avatarUrl: profile.picture,
        registeredAt: new Date().toISOString()
      };
      users.push(student);
      try {
        writeUsers(users);
        appendAccountRecord('Registrations', {
          StudentId: student.id,
          FullName: student.name,
          Email: student.email,
          Mobile: '',
          RegisteredAt: indiaTimestamp(new Date(student.registeredAt))
        });
        appendAccountRecord('LoginHistory', {
          StudentId: student.id,
          FullName: student.name,
          Email: student.email,
          Mobile: '',
          LoggedInAt: indiaTimestamp()
        });
      } catch (e) {
        try { fs.writeFileSync(USERS_FILE, previousUsers); } catch {}
        return res.status(500).json({ error: `Could not save Google registration data: ${e.message}` });
      }
    }

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, student.id);
    subscriptionStore.syncUser(student);
    return res.json({
      token,
      student: toPublicStudentPayload(student)
    });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || 'Could not sign in with Google.' });
  }
});

app.post('/api/auth/login', (req,res) => {
  const { email, password } = req.body || {};
  const student = readUsers().find(u => u.email === String(email || '').trim().toLowerCase());
  if (student && !student.passwordHash)
    return res.status(401).json({ error:'This account uses Google Sign-In. Please click Continue with Google.' });
  if (!student || !verifyPassword(String(password || ''), student.passwordHash))
    return res.status(401).json({ error:'Incorrect email or password.' });
  try {
    appendAccountRecord('LoginHistory', {
      StudentId:student.id,
      FullName:student.name,
      Email:student.email,
      Mobile:student.mobile || '',
      LoggedInAt:indiaTimestamp()
    });
  } catch(e) {
    return res.status(500).json({ error:`Could not save login history: ${e.message}` });
  }
  const token = crypto.randomBytes(32).toString('hex'); sessions.set(token, student.id);
  subscriptionStore.syncUser(student);
  res.json({ token, student: toPublicStudentPayload(student) });
});
app.post('/api/auth/otp/send', async (req,res) => {
  const mobile = normalizeMobile(req.body?.mobile);
  if (!mobile) return res.status(400).json({ error:'Enter a valid 10-digit mobile number.' });
  const student = readUsers().find(u => normalizeMobile(u.mobile) === mobile);
  if (!student) return res.status(404).json({ error:'No account found with this mobile number. Please register first.' });
  const existing = otpSessions.get(mobile);
  if (existing && existing.expiresAt > Date.now() - 30000)
    return res.status(429).json({ error:'Please wait before requesting another OTP.' });
  const code = String(crypto.randomInt(100000, 1000000));
  otpSessions.set(mobile, { code, expiresAt:Date.now() + 5*60*1000, attempts:0, studentId:student.id });
  try {
    await sendSms(mobile, `Your OlympIQ login OTP is ${code}. It expires in 5 minutes.`);
  } catch(e) {
    otpSessions.delete(mobile);
    return res.status(502).json({ error:`Could not send SMS: ${e.message}` });
  }
  const response = { message:`OTP sent to +91 ${mobile.slice(0,2)}******${mobile.slice(-2)}.` };
  if (!process.env.TWILIO_ACCOUNT_SID) response.demoOtp = code;
  res.json(response);
});
app.post('/api/auth/otp/verify', (req,res) => {
  const mobile = normalizeMobile(req.body?.mobile);
  const otp = String(req.body?.otp || '').trim();
  const pending = otpSessions.get(mobile);
  if (!pending) return res.status(400).json({ error:'Request a new OTP first.' });
  if (Date.now() > pending.expiresAt) {
    otpSessions.delete(mobile);
    return res.status(400).json({ error:'OTP expired. Please request a new one.' });
  }
  pending.attempts += 1;
  if (pending.attempts > 5) {
    otpSessions.delete(mobile);
    return res.status(429).json({ error:'Too many incorrect attempts. Request a new OTP.' });
  }
  if (!/^\d{6}$/.test(otp) || otp !== pending.code)
    return res.status(401).json({ error:'Incorrect OTP.' });
  const student = readUsers().find(u => u.id === pending.studentId);
  otpSessions.delete(mobile);
  if (!student) return res.status(404).json({ error:'Student account not found.' });
  try {
    appendAccountRecord('LoginHistory', {
      StudentId:student.id,
      FullName:student.name,
      Email:student.email,
      Mobile:student.mobile || '',
      LoggedInAt:indiaTimestamp()
    });
  } catch(e) {
    return res.status(500).json({ error:`Could not save login history: ${e.message}` });
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, student.id);
  subscriptionStore.syncUser(student);
  res.json({ token, student: toPublicStudentPayload(student) });
});

function toPublicStudentPayload(student) {
  if (!student) return null;
  return {
    id: student.id,
    name: student.name,
    email: student.email,
    mobile: student.mobile || '',
    authProvider: student.authProvider || 'local',
    avatarUrl: student.avatarUrl || '',
    preferredClass: student.preferredClass || '',
    school: student.school || '',
    city: student.city || '',
    hasPassword: Boolean(student.passwordHash),
    registeredAt: student.registeredAt || ''
  };
}

app.get('/api/me', auth, (req,res) => {
  subscriptionStore.syncUser(req.student);
  const subscription = subscriptionStore.getUserSubscriptionSummary(req.student.id);
  res.json({
    student: toPublicStudentPayload(req.student),
    subscription
  });
});

app.put('/api/me/profile', auth, (req, res) => {
  try {
    const cleanName = String(req.body?.name ?? '').trim();
    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ error: 'Please enter a valid full name (at least 2 characters).' });
    }
    const rawClass = String(req.body?.preferredClass ?? '').trim();
    const parsedClass = rawClass ? parseClass(rawClass) : null;
    if (rawClass && parsedClass === null) {
      return res.status(400).json({ error: 'Preferred class must be between 1 and 12.' });
    }
    const cleanSchool = String(req.body?.school ?? '').trim().slice(0, 120);
    const cleanCity = String(req.body?.city ?? '').trim().slice(0, 80);

    const users = readUsers();
    const idx = users.findIndex(u => u.id === req.student.id);
    if (idx < 0) return res.status(404).json({ error: 'Student account not found.' });

    users[idx] = {
      ...users[idx],
      name: cleanName.slice(0, 80),
      preferredClass: parsedClass ? String(parsedClass) : '',
      school: cleanSchool,
      city: cleanCity,
      updatedAt: new Date().toISOString()
    };
    writeUsers(users);
    subscriptionStore.syncUser(users[idx]);
    return res.json({ student: toPublicStudentPayload(users[idx]) });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Could not update profile.' });
  }
});

app.put('/api/me/contact', auth, (req, res) => {
  try {
    const nextEmail = String(req.body?.email ?? '').trim().toLowerCase();
    const rawMobile = String(req.body?.mobile ?? '').trim();
    const nextMobile = rawMobile ? normalizeMobile(rawMobile) : '';
    const currentPassword = String(req.body?.currentPassword ?? '');

    if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (rawMobile && !nextMobile) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    const users = readUsers();
    const idx = users.findIndex(u => u.id === req.student.id);
    if (idx < 0) return res.status(404).json({ error: 'Student account not found.' });
    const existing = users[idx];
    const emailChanged = nextEmail !== String(existing.email || '').toLowerCase();

    if (emailChanged && existing.passwordHash && !verifyPassword(currentPassword, existing.passwordHash)) {
      return res.status(401).json({ error: 'Please enter your current password to change your email ID.' });
    }
    if (users.some(u => u.id !== existing.id && String(u.email || '').toLowerCase() === nextEmail)) {
      return res.status(409).json({ error: 'This email address is already linked to another account.' });
    }
    if (nextMobile && users.some(u => u.id !== existing.id && normalizeMobile(u.mobile) === nextMobile)) {
      return res.status(409).json({ error: 'This mobile number is already linked to another account.' });
    }

    users[idx] = {
      ...existing,
      email: nextEmail,
      mobile: nextMobile,
      updatedAt: new Date().toISOString()
    };
    writeUsers(users);
    subscriptionStore.syncUser(users[idx]);
    return res.json({ student: toPublicStudentPayload(users[idx]) });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Could not update contact details.' });
  }
});

app.put('/api/me/password', auth, (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const users = readUsers();
    const idx = users.findIndex(u => u.id === req.student.id);
    if (idx < 0) return res.status(404).json({ error: 'Student account not found.' });
    const existing = users[idx];

    if (existing.passwordHash && !verifyPassword(currentPassword, existing.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    users[idx] = {
      ...existing,
      passwordHash: hashPassword(newPassword),
      updatedAt: new Date().toISOString()
    };
    writeUsers(users);
    return res.json({ ok: true, student: toPublicStudentPayload(users[idx]) });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Could not update password.' });
  }
});

app.get('/api/me/feedback', auth, (req, res) => {
  try {
    const items = subscriptionStore.listStudentFeedback({ userId: req.student.id, limit: 15 });
    res.json({ feedback: items });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Could not load feedback history.' });
  }
});

app.post('/api/me/feedback', auth, (req, res) => {
  try {
    const saved = subscriptionStore.saveStudentFeedback({
      userId: req.student.id,
      studentName: req.student.name,
      studentEmail: req.student.email,
      rating: req.body?.rating,
      category: req.body?.category,
      message: req.body?.message
    });
    res.status(201).json({ ok: true, feedback: saved });
  } catch (err) {
    res.status(400).json({ error: err?.message || 'Could not save feedback.' });
  }
});

app.get('/api/me/avatar', auth, async (req, res) => {
  try {
    const rawUrl = String(req.student?.avatarUrl || '').trim();
    if (!rawUrl) return res.status(404).json({ error: 'No profile photo found.' });
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return res.status(400).json({ error: 'Invalid profile photo URL.' });
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return res.status(400).json({ error: 'Unsupported avatar URL protocol.' });
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost'
      || host === '0.0.0.0'
      || host === '::1'
      || /^127\./.test(host)
      || /^10\./.test(host)
      || /^192\.168\./.test(host)
      || /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return res.status(403).json({ error: 'Forbidden avatar host.' });
    }
    const imgRes = await fetch(parsed.toString(), { signal: AbortSignal.timeout(8000) });
    if (!imgRes.ok) return res.status(502).json({ error: 'Could not fetch profile photo.' });
    const contentType = String(imgRes.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/')) {
      return res.status(415).json({ error: 'Avatar URL did not return an image.' });
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (!buf.length || buf.length > 2 * 1024 * 1024) {
      return res.status(413).json({ error: 'Profile photo exceeds allowed size.' });
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(buf);
  } catch (err) {
    res.status(502).json({ error: err?.message || 'Could not load profile photo.' });
  }
});
app.get('/api/lessons', (req, res) => {
  try {
    const lessons = adminStore.listInteractiveLessons({
      classNumber: req.query.class,
      subject: req.query.subject,
      publishedOnly: true
    });
    res.json({ lessons });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load interactive lessons.' });
  }
});

app.get('/api/classes', (req,res) => {
  try {
    const catalog = adminStore.getCatalogOverview();
    const activeSet = new Set(catalog.classes.filter(c => c.activeStatus).map(c => c.classNumber));
    const publishedTests = adminStore.listMockTests({ includeUnpublished: false });
    const classCounts = {};
    publishedTests.forEach(t => {
      classCounts[t.classNumber] = (classCounts[t.classNumber] || 0) + 1;
    });
    const classes = [...new Set(publishedTests.map(t => t.classNumber))]
      .filter(c => activeSet.has(c))
      .sort((a,b) => a-b);
    const catalogClasses = catalog.classes.map(c => ({
      ...c,
      testCount: classCounts[c.classNumber] || 0
    }));
    res.json({ classes, classCounts, catalogClasses });
  } catch(e) { res.status(500).json({ error:e.message }); }
});
app.get('/api/catalog', (req, res) => {
  try {
    const overview = adminStore.getCatalogOverview();
    const classFilter = req.query.class ? parseClass(req.query.class) : null;
    const activeClasses = overview.classes.filter(c => c.activeStatus);
    const activeOlympiads = overview.olympiads.filter(o =>
      o.activeStatus && (classFilter === null || o.applicableClasses.includes(classFilter))
    );
    const publishedTests = adminStore.listMockTests({
      classNumber: classFilter ?? undefined,
      includeUnpublished: false
    });
    res.json({
      classes: activeClasses,
      olympiads: activeOlympiads,
      subjects: overview.subjects.filter(s => s.activeStatus),
      testsCount: publishedTests.length
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load catalog.' });
  }
});
app.get('/api/tests', (req,res) => {
  try {
    const classNumber = req.query.class ? parseClass(req.query.class) : null;
    if (req.query.class && classNumber === null) {
      return res.status(400).json({ error:'Select a class from 1 to 12.' });
    }
    const olympiad = req.query.olympiad ? String(req.query.olympiad).trim() : '';
    const subject = req.query.subject ? String(req.query.subject).trim() : '';
    const viewer = getOptionalStudent(req);
    const subscription = viewer ? subscriptionStore.getUserSubscriptionSummary(viewer.id) : null;
    const isPremiumUser = Boolean(subscription?.isPremium);
    const tests = adminStore.listMockTests({
      classNumber: classNumber ?? undefined,
      olympiad,
      subject,
      includeUnpublished: false
    }).map(test => ({
      ...test,
      locked: test.accessType === 'premium' && !isPremiumUser
    }));
    res.json({ tests, isPremiumUser });
  } catch(e) {
    res.status(500).json({ error:e.message });
  }
});
app.get('/api/subjects', (req,res) => {
  try {
    const classNumber = parseClass(req.query.class);
    if (classNumber === null) return res.status(400).json({ error:'Select a class from 1 to 12.' });
    const olympiad = req.query.olympiad ? String(req.query.olympiad).trim() : '';
    const viewer = getOptionalStudent(req);
    const subscription = viewer ? subscriptionStore.getUserSubscriptionSummary(viewer.id) : null;
    const isPremiumUser = Boolean(subscription?.isPremium);
    const tests = adminStore.listMockTests({ classNumber, olympiad, includeUnpublished: false });
    const subjects = tests.map(test => ({
      subject: test.subject,
      count: test.totalQuestions,
      testId: test.testId,
      olympiad: test.olympiad,
      chapter: test.chapter,
      testName: test.testName,
      durationMinutes: test.durationMinutes,
      totalMarks: test.totalMarks,
      negativeMarks: test.negativeMarks,
      difficulty: test.difficulty,
      accessType: test.accessType,
      publishedStatus: test.publishedStatus,
      instructions: test.instructions,
      locked: test.accessType === 'premium' && !isPremiumUser
    }));
    const catalog = adminStore.getCatalogOverview();
    const applicableOlympiads = catalog.olympiads.filter(o => o.activeStatus && o.applicableClasses.includes(classNumber));
    res.json({ subjects, olympiads: applicableOlympiads });
  } catch(e) { res.status(500).json({ error:e.message }); }
});
app.get('/api/public/exam/:subject', (req,res) => {
  try {
    const classNumber = parseClass(req.query.class);
    if (classNumber === null) return res.status(400).json({ error:'Select a class from 1 to 12.' });
    const subject = decodeURIComponent(req.params.subject).trim();
    const testId = req.query.testId ? String(req.query.testId).trim() : '';
    const olympiad = req.query.olympiad ? String(req.query.olympiad).trim() : '';
    const testMeta = adminStore.resolveMockTestForExam({ testId, classNumber, subject, olympiad });
    if (!testMeta || !testMeta.publishedStatus) {
      return res.status(404).json({ error:'No published mock test is available for this selection.' });
    }
    if (testMeta.accessType === 'premium') {
      return res.status(403).json({
        error:'This is a Premium Olympiad Mock Test. Please login and activate a Premium plan to attempt it.',
        code:'PREMIUM_REQUIRED',
        requiresAuth:true,
        test: testMeta
      });
    }
    const rawQs = (testMeta.questions || []).filter(q => q.publicationStatus === 'published');
    if (!rawQs.length) return res.status(404).json({ error:'No questions are available for this selection.' });
    const prepared = prepareAttemptQuestions(testMeta, rawQs);
    const config = readPerformanceConfig();
    const attemptId = crypto.randomUUID();
    const examName = testMeta.testName || formatExamName(subject, classNumber, config.examNameTemplate);
    adminStore.createAttemptSnapshot({
      attemptId,
      userId: null,
      isGuest: true,
      testId: testMeta.testId,
      classNumber: testMeta.classNumber,
      olympiad: testMeta.olympiad,
      subject: testMeta.subject,
      examName,
      snapshotQuestions: prepared,
      showExplanationAfterSubmit: testMeta.showExplanationAfterSubmit !== false
    });
    res.json({
      attemptId,
      testId:testMeta.testId,
      olympiad:testMeta.olympiad,
      accessType:testMeta.accessType,
      durationMinutes:testMeta.durationMinutes || 5,
      negativeMarks:testMeta.negativeMarks || 0,
      autoSubmit:testMeta.autoSubmit !== false,
      instructions:testMeta.instructions || '',
      examName,
      questions:prepared.map(({answer, explanation, ...q}) => q)
    });
  } catch(e) {
    res.status(500).json({ error:e.message });
  }
});
app.post('/api/public/exam/submit', (req,res) => {
  try {
    const { attemptId, testId, subject, answers, timeTakenSeconds } = req.body || {};
    const classNumber = parseClass(req.body?.class);
    if (!subject || !Array.isArray(answers) || classNumber === null)
      return res.status(400).json({ error:'Invalid guest exam submission.' });
    const snapshotRecord = attemptId ? adminStore.getAttemptSnapshotRecord(attemptId) : null;
    const resolvedTestId = snapshotRecord?.testId || String(testId || '').trim();
    const testMeta = adminStore.resolveMockTestForExam({
      testId: resolvedTestId,
      classNumber,
      subject: String(subject).trim()
    });
    if (!testMeta || !testMeta.publishedStatus) {
      return res.status(404).json({ error:'No published mock test is available for this selection.' });
    }
    if (testMeta.accessType === 'premium') {
      return res.status(403).json({
        error:'Premium mock tests cannot be submitted in guest mode.',
        code:'PREMIUM_REQUIRED',
        requiresAuth:true
      });
    }
    const snapshotQs = snapshotRecord?.questionsSnapshot?.length
      ? snapshotRecord.questionsSnapshot
      : prepareAttemptQuestions(testMeta, testMeta.questions || []);
    const resolved = resolveAuthoritativeSubmission({
      allQuestions: snapshotQs,
      snapshotQuestions: snapshotQs,
      classNumber,
      subject,
      answers
    });
    if (resolved.error) return res.status(resolved.status || 400).json({ error:resolved.error });
    const { result, review, negativeDeducted } = buildExamSummary({
      attemptId,
      studentName:'Guest Student',
      subject:testMeta.subject || String(subject).trim(),
      classNumber,
      olympiad:testMeta.olympiad || '',
      testId:testMeta.testId,
      examName:snapshotRecord?.examName || testMeta.testName || '',
      showExplanationAfterSubmit:snapshotRecord ? snapshotRecord.showExplanationAfterSubmit : testMeta.showExplanationAfterSubmit !== false,
      submitted:resolved.submitted,
      timeTakenSeconds
    });
    adminStore.recordSubmittedAttempt({
      attemptId: result.attemptId,
      userId: null,
      isGuest: true,
      studentName: 'Guest Student',
      studentEmail: '',
      testId: testMeta.testId,
      classNumber,
      olympiad: testMeta.olympiad || '',
      subject: result.subject,
      examName: result.examName,
      questionsSnapshot: snapshotQs,
      review,
      result,
      negativeDeducted,
      showExplanationAfterSubmit: snapshotRecord ? snapshotRecord.showExplanationAfterSubmit : testMeta.showExplanationAfterSubmit !== false
    });
    res.json({ result, review });
  } catch(e) {
    res.status(500).json({ error:e.message || 'Could not calculate the guest result.' });
  }
});
app.get('/api/dashboard', auth, (req,res) => {
  try {
    const classNumber = parseClass(req.query.class);
    if (classNumber === null) return res.status(400).json({ error:'Select a class from 1 to 12.' });
    const pointsBySubject = new Map();
    const examHistory = [];
    const incorrectQuestionIdSet = new Set();
    let totalQuestions = 0;
    let totalAttempted = 0;
    let totalCorrect = 0;
    let totalWrong = 0;
    let totalUnattempted = 0;
    let totalMarksObtained = 0;
    let totalMarksAvailable = 0;
    let timedSeconds = 0;
    let timedQuestions = 0;

    readResults().forEach((row, idx) => {
      if (String(row.StudentId) !== req.student.id) return;
      const rowClass = parseClass(row.Class);
      const subject = String(row.Subject || '').trim();
      if (!subject) return;
      const points = Number(row.Points ?? row.MarksObtained ?? 0);
      const totalPoints = Number(row.TotalPoints ?? row.TotalMarks ?? 0);
      if (!Number.isFinite(points) || !Number.isFinite(totalPoints)) return;

      const qCount = Number(row.Questions ?? 0);
      const attCount = Number(row.Attempted ?? 0);
      const corCount = Number(row.Correct ?? 0);
      const wrongCount = row.Wrong !== '' && row.Wrong !== undefined ? Number(row.Wrong) : Math.max(0, attCount - corCount);
      const unattCount = row.Unattempted !== '' && row.Unattempted !== undefined ? Number(row.Unattempted) : Math.max(0, qCount - attCount);
      const rowTime = row.TimeTakenSeconds !== '' && row.TimeTakenSeconds !== undefined ? Number(row.TimeTakenSeconds) : NaN;
      const submittedAt = row.SubmittedAt ? String(row.SubmittedAt) : '';
      const pct = row.Percentage !== '' && row.Percentage !== undefined
        ? Number(row.Percentage)
        : (totalPoints ? Number((points / totalPoints * 100).toFixed(2)) : 0);
      const rowAttemptId = String(row.AttemptId || `${submittedAt || 'attempt'}-${idx}`);

      examHistory.push({
        attemptId: rowAttemptId,
        studentName: String(row.StudentName || req.student.name),
        examName: String(row.ExamName || `${subject} Exam`),
        subject,
        classNumber: rowClass,
        submittedAt,
        testDate: submittedAt ? indiaTimestamp(new Date(submittedAt)) : 'Recorded attempt',
        marksObtained: points,
        totalMarks: totalPoints,
        percentage: Number.isFinite(pct) ? pct : 0,
        performanceLabel: String(row.PerformanceLabel || row.Grade || ''),
        correct: Number.isFinite(corCount) ? corCount : 0,
        wrong: Number.isFinite(wrongCount) ? wrongCount : 0,
        unattempted: Number.isFinite(unattCount) ? unattCount : 0,
        attempted: Number.isFinite(attCount) ? attCount : 0,
        totalQuestions: Number.isFinite(qCount) ? qCount : 0,
        timeTakenSeconds: Number.isFinite(rowTime) && rowTime >= 0 ? rowTime : null,
        timeTaken: String(row.TimeTaken || (Number.isFinite(rowTime) && rowTime >= 0 ? formatDuration(rowTime) : 'Not recorded'))
      });

      if (rowClass !== classNumber) return;

      String(row.IncorrectQuestionIds || '')
        .split(',')
        .map(id => id.trim())
        .filter(Boolean)
        .forEach(id => incorrectQuestionIdSet.add(id));

      const totals = pointsBySubject.get(subject) || {
        subject,
        points:0,
        totalPoints:0,
        exams:0,
        totalQuestions:0,
        attempted:0,
        correct:0,
        wrong:0,
        unattempted:0
      };
      totals.points += points;
      totals.totalPoints += totalPoints;
      totals.exams += 1;
      if (Number.isFinite(qCount) && qCount > 0) {
        totals.totalQuestions += qCount;
        totalQuestions += qCount;
      }
      if (Number.isFinite(attCount) && attCount >= 0) {
        totals.attempted += attCount;
        totalAttempted += attCount;
      }
      if (Number.isFinite(corCount) && corCount >= 0) {
        totals.correct += corCount;
        totalCorrect += corCount;
      }
      if (Number.isFinite(wrongCount) && wrongCount >= 0) {
        totals.wrong += wrongCount;
        totalWrong += wrongCount;
      }
      if (Number.isFinite(unattCount) && unattCount >= 0) {
        totals.unattempted += unattCount;
        totalUnattempted += unattCount;
      }
      totalMarksObtained += points;
      totalMarksAvailable += totalPoints;
      if (Number.isFinite(rowTime) && rowTime >= 0 && Number.isFinite(qCount) && qCount > 0) {
        timedSeconds += rowTime;
        timedQuestions += qCount;
      }
      pointsBySubject.set(subject, totals);
    });

    const subjectList = Array.from(pointsBySubject.values());
    const subjectPerformance = subjectList.map(item => ({
      name: item.subject,
      exams: item.exams,
      totalQuestions: item.totalQuestions,
      attempted: item.attempted,
      correct: item.correct,
      wrong: item.wrong,
      unattempted: item.unattempted,
      marksObtained: item.points,
      totalMarks: item.totalPoints,
      percentage: item.totalPoints ? Number((item.points / item.totalPoints * 100).toFixed(1)) : 0,
      accuracy: item.attempted ? Number((item.correct / item.attempted * 100).toFixed(1)) : 0,
      correctAnswerRate: item.totalQuestions ? Number((item.correct / item.totalQuestions * 100).toFixed(1)) : 0
    }));

    const overallPercentage = totalMarksAvailable ? Number((totalMarksObtained / totalMarksAvailable * 100).toFixed(1)) : 0;
    const accuracy = totalAttempted ? Number((totalCorrect / totalAttempted * 100).toFixed(1)) : 0;
    const correctAnswerRate = totalQuestions ? Number((totalCorrect / totalQuestions * 100).toFixed(1)) : 0;
    const avgTimePerQuestionSeconds = timedQuestions > 0 ? Number((timedSeconds / timedQuestions).toFixed(1)) : null;

    const analytics = subjectList.length > 0 ? {
      overallPercentage,
      accuracy,
      correctAnswerRate,
      avgTimePerQuestionSeconds,
      avgTimePerQuestion: formatAverageSeconds(avgTimePerQuestionSeconds),
      totalQuestions,
      attempted: totalAttempted,
      correct: totalCorrect,
      wrong: totalWrong,
      unattempted: totalUnattempted,
      marksObtained: totalMarksObtained,
      totalMarks: totalMarksAvailable,
      subjectPerformance,
      chapterPerformance: []
    } : null;

    examHistory.sort((a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime());
    subscriptionStore.syncUser(req.student);
    const subscription = subscriptionStore.getUserSubscriptionSummary(req.student.id);
    const publishedTests = adminStore.listMockTests({ includeUnpublished: false });
    const availablePremiumTests = publishedTests
      .filter(test => test.accessType === 'premium')
      .map(test => ({
        ...test,
        locked: !subscription.isPremium
      }));
    res.json({
      subjects:subjectList,
      analytics,
      examHistory,
      previousIncorrectCount:incorrectQuestionIdSet.size,
      subscription,
      availablePremiumTestsCount: availablePremiumTests.length,
      availablePremiumTests
    });
  } catch(e) { res.status(500).json({ error:e.message || 'Could not load dashboard.' }); }
});
function startAuthenticatedExamForTest({ req, res, testMeta }) {
  if (!testMeta || !testMeta.publishedStatus) {
    return res.status(404).json({ error:'No published mock test is available for this selection.', code:'TEST_UNPUBLISHED' });
  }
  const subscription = subscriptionStore.getUserSubscriptionSummary(req.student.id);
  if (testMeta.accessType === 'premium' && !subscription.isPremium) {
    return res.status(403).json({
      error:'Your Premium subscription is inactive or expired. Upgrade or renew to unlock this Premium Mock Test.',
      code:'PREMIUM_REQUIRED',
      subscription,
      test: testMeta
    });
  }
  const rawQs = (testMeta.questions || []).filter(q => q.publicationStatus === 'published');
  if (!rawQs.length) return res.status(404).json({ error:'No questions are available for this selection.' });
  const prepared = prepareAttemptQuestions(testMeta, rawQs);
  const config = readPerformanceConfig();
  const attemptId = crypto.randomUUID();
  const examName = testMeta.testName || formatExamName(testMeta.subject, testMeta.classNumber, config.examNameTemplate);
  pruneIssuedAttempts();
  issuedAttempts.set(attemptId, {
    studentId:req.student.id,
    testId:testMeta.testId,
    classNumber:testMeta.classNumber,
    subject:testMeta.subject.toLowerCase(),
    startedAt:Date.now()
  });
  adminStore.createAttemptSnapshot({
    attemptId,
    userId:req.student.id,
    isGuest:false,
    testId:testMeta.testId,
    classNumber:testMeta.classNumber,
    olympiad:testMeta.olympiad,
    subject:testMeta.subject,
    examName,
    snapshotQuestions:prepared,
    showExplanationAfterSubmit:testMeta.showExplanationAfterSubmit !== false
  });
  // Answer keys and explanations remain inside the server snapshot until submission.
  res.json({
    attemptId,
    testId:testMeta.testId,
    olympiad:testMeta.olympiad,
    accessType:testMeta.accessType,
    durationMinutes:testMeta.durationMinutes || 5,
    negativeMarks:testMeta.negativeMarks || 0,
    autoSubmit:testMeta.autoSubmit !== false,
    instructions:testMeta.instructions || '',
    examName,
    questions:prepared.map(({answer, explanation, ...q}) => q)
  });
}
app.get('/api/exam/by-id/:testId', auth, (req, res) => {
  try {
    const testId = decodeURIComponent(req.params.testId || '').trim();
    const testMeta = adminStore.resolveMockTestForExam({ testId });
    return startAuthenticatedExamForTest({ req, res, testMeta });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/exam/:subject', auth, (req,res) => {
  try {
    const classNumber = parseClass(req.query.class);
    if (classNumber === null) return res.status(400).json({ error:'Select a class from 1 to 12.' });
    const subject = decodeURIComponent(req.params.subject).trim();
    const testId = req.query.testId ? String(req.query.testId).trim() : '';
    const olympiad = req.query.olympiad ? String(req.query.olympiad).trim() : '';
    const testMeta = adminStore.resolveMockTestForExam({ testId, classNumber, subject, olympiad });
    return startAuthenticatedExamForTest({ req, res, testMeta });
  } catch(e) { res.status(500).json({ error:e.message }); }
});
app.post('/api/exam/submit', auth, (req,res) => {
  try {
    const { attemptId, testId, subject, answers, timeTakenSeconds } = req.body || {};
    const classNumber = parseClass(req.body?.class);
    if (!subject || !Array.isArray(answers)) return res.status(400).json({ error:'Invalid submission.' });
    if (classNumber === null) return res.status(400).json({ error:'Select a class from 1 to 12.' });

    const requestedAttemptId = String(attemptId || '').trim();
    const issued = requestedAttemptId ? issuedAttempts.get(requestedAttemptId) : null;
    const dbSnapshot = requestedAttemptId ? adminStore.getAttemptSnapshotRecord(requestedAttemptId) : null;
    if ((issued && issued.studentId !== req.student.id) || (dbSnapshot && dbSnapshot.userId && dbSnapshot.userId !== req.student.id)) {
      return res.status(403).json({ error:'This exam attempt belongs to another student account.' });
    }
    const resolvedTestId = String(dbSnapshot?.testId || issued?.testId || testId || '').trim();
    const testMeta = adminStore.resolveMockTestForExam({
      testId: resolvedTestId,
      classNumber,
      subject: String(subject).trim()
    });
    if (!testMeta || !testMeta.publishedStatus) {
      return res.status(404).json({ error:'This mock test is not published.' });
    }
    if (testMeta.accessType === 'premium') {
      const issuedMatchesExam = Boolean(
        issued &&
        issued.classNumber === classNumber &&
        issued.subject === String(subject).trim().toLowerCase()
      );
      if (!issuedMatchesExam) {
        const subscription = subscriptionStore.getUserSubscriptionSummary(req.student.id);
        if (!subscription.isPremium) {
          return res.status(403).json({
            error:'An active Premium subscription is required to submit this Premium Mock Test.',
            code:'PREMIUM_REQUIRED'
          });
        }
      }
    }
    if (requestedAttemptId) issuedAttempts.delete(requestedAttemptId);

    const snapshotQs = dbSnapshot?.questionsSnapshot?.length
      ? dbSnapshot.questionsSnapshot
      : prepareAttemptQuestions(testMeta, testMeta.questions || []);
    const resolved = resolveAuthoritativeSubmission({
      allQuestions: snapshotQs,
      snapshotQuestions: snapshotQs,
      classNumber,
      subject,
      answers
    });
    if (resolved.error) return res.status(resolved.status || 400).json({ error:resolved.error });

    const alreadySubmittedDb = requestedAttemptId && dbSnapshot?.status === 'submitted';
    const uniqueAttemptId = requestedAttemptId && !getAttemptSnapshot(req.student.id, requestedAttemptId) && !alreadySubmittedDb
      ? requestedAttemptId
      : crypto.randomUUID();
    const serverElapsedSeconds = issued
      ? Math.max(0, Math.round((Date.now() - issued.startedAt) / 1000))
      : null;
    const trustedTimeSeconds = Number.isFinite(Number(timeTakenSeconds)) && Number(timeTakenSeconds) >= 0
      ? Math.round(Number(timeTakenSeconds))
      : serverElapsedSeconds;

    const { result, review, negativeDeducted } = buildExamSummary({
      attemptId:uniqueAttemptId,
      studentName:req.student.name,
      subject:testMeta.subject || String(subject).trim(),
      classNumber,
      olympiad:testMeta.olympiad || '',
      testId:testMeta.testId,
      examName:dbSnapshot?.examName || testMeta.testName || '',
      showExplanationAfterSubmit:dbSnapshot ? dbSnapshot.showExplanationAfterSubmit : testMeta.showExplanationAfterSubmit !== false,
      submitted:resolved.submitted,
      timeTakenSeconds:trustedTimeSeconds
    });
    const incorrectQuestionIds = review
      .filter(item => item.status === 'incorrect')
      .map(item => item.questionId)
      .join(',');
    appendResult({
      AttemptId:result.attemptId,
      SubmittedAt:result.submittedAt, StudentName:req.student.name, StudentEmail:req.student.email,
      StudentId:req.student.id, Class:classNumber, Subject:result.subject, ExamName:result.examName,
      Questions:result.totalQuestions, Attempted:result.attempted, Correct:result.correct,
      Wrong:result.wrong, Unattempted:result.unattempted,
      IncorrectQuestionIds:incorrectQuestionIds,
      Points:result.marksObtained, TotalPoints:result.totalMarks,
      MarksObtained:result.marksObtained, TotalMarks:result.totalMarks, Percentage:result.percentage,
      Grade:result.grade, PerformanceLabel:result.performanceLabel,
      TimeTakenSeconds:result.timeTakenSeconds ?? '', TimeTaken:result.timeTaken
    });
    saveAttemptSnapshot(req.student.id, result, review);
    adminStore.recordSubmittedAttempt({
      attemptId: result.attemptId,
      userId: req.student.id,
      isGuest: false,
      studentName: req.student.name,
      studentEmail: req.student.email,
      testId: testMeta.testId,
      classNumber,
      olympiad: testMeta.olympiad || '',
      subject: result.subject,
      examName: result.examName,
      questionsSnapshot: snapshotQs,
      review,
      result,
      negativeDeducted,
      showExplanationAfterSubmit: dbSnapshot ? dbSnapshot.showExplanationAfterSubmit : testMeta.showExplanationAfterSubmit !== false
    });
    res.json({ result, review });
  } catch(e) { res.status(500).json({ error:e.message || 'Could not save result.' }); }
});

app.get('/api/attempts/:attemptId', auth, (req, res) => {
  try {
    const attemptId = decodeURIComponent(req.params.attemptId || '').trim();
    if (!attemptId) return res.status(400).json({ error: 'Attempt ID is required.' });
    const snapshot = getAttemptSnapshot(req.student.id, attemptId);
    if (snapshot) return res.json(snapshot);

    const rows = readResults();
    const matched = rows
      .map((row, idx) => ({ row, idx }))
      .find(({ row, idx }) => {
        if (String(row.StudentId) !== req.student.id) return false;
        const rowId = String(row.AttemptId || `${row.SubmittedAt || 'attempt'}-${idx}`);
        return rowId === attemptId;
      });
    if (!matched) return res.status(404).json({ error: 'Exam attempt not found.' });

    const { row } = matched;
    const subject = String(row.Subject || '').trim();
    const classNumber = parseClass(row.Class);
    const marksObtained = Number(row.MarksObtained ?? row.Points ?? 0);
    const totalMarks = Number(row.TotalMarks ?? row.TotalPoints ?? 0);
    const percentage = row.Percentage !== '' && row.Percentage !== undefined
      ? Number(row.Percentage)
      : (totalMarks ? Number((marksObtained / totalMarks * 100).toFixed(2)) : 0);
    const totalQuestions = Number(row.Questions ?? 0);
    const attempted = Number(row.Attempted ?? 0);
    const correct = Number(row.Correct ?? 0);
    const wrong = row.Wrong !== '' && row.Wrong !== undefined ? Number(row.Wrong) : Math.max(0, attempted - correct);
    const unattempted = row.Unattempted !== '' && row.Unattempted !== undefined ? Number(row.Unattempted) : Math.max(0, totalQuestions - attempted);
    const rowTime = row.TimeTakenSeconds !== '' && row.TimeTakenSeconds !== undefined ? Number(row.TimeTakenSeconds) : NaN;
    const timeTakenSeconds = Number.isFinite(rowTime) && rowTime >= 0 ? rowTime : null;
    const perf = performanceFor(percentage);
    const submittedAt = row.SubmittedAt ? String(row.SubmittedAt) : '';

    return res.json({
      result: {
        attemptId,
        studentName: String(row.StudentName || req.student.name),
        examName: String(row.ExamName || `${subject} Exam`),
        classNumber,
        subject,
        submittedAt,
        testDate: submittedAt ? indiaTimestamp(new Date(submittedAt)) : 'Recorded attempt',
        marksObtained,
        totalMarks,
        percentage,
        grade: String(row.Grade || gradeFor(percentage)),
        performanceLabel: String(row.PerformanceLabel || perf.label),
        performanceMessage: perf.message,
        correct,
        wrong,
        unattempted,
        attempted,
        totalQuestions,
        timeTakenSeconds,
        timeTaken: String(row.TimeTaken || formatDuration(timeTakenSeconds)),
        analytics: {
          overallPercentage: percentage,
          accuracy: attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0,
          correctAnswerRate: totalQuestions > 0 ? Number(((correct / totalQuestions) * 100).toFixed(1)) : 0,
          avgTimePerQuestionSeconds: timeTakenSeconds !== null && totalQuestions > 0 ? Number((timeTakenSeconds / totalQuestions).toFixed(1)) : null,
          avgTimePerQuestion: timeTakenSeconds !== null && totalQuestions > 0 ? formatAverageSeconds(timeTakenSeconds / totalQuestions) : 'Not recorded',
          totalQuestions,
          attempted,
          correct,
          wrong,
          unattempted,
          marksObtained,
          totalMarks,
          subjectPerformance: subject ? [{
            name: subject,
            totalQuestions,
            attempted,
            correct,
            wrong,
            unattempted,
            marksObtained,
            totalMarks,
            percentage,
            accuracy: attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0,
            correctAnswerRate: totalQuestions > 0 ? Number(((correct / totalQuestions) * 100).toFixed(1)) : 0
          }] : [],
          chapterPerformance: []
        }
      },
      review: []
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load exam attempt.' });
  }
});

app.get('/api/practice/incorrect', auth, (req, res) => {
  try {
    const classFilter = req.query.class ? parseClass(req.query.class) : null;
    const subjectFilter = req.query.subject ? String(req.query.subject).trim().toLowerCase() : '';
    const rows = readResults()
      .filter(row => String(row.StudentId) === req.student.id)
      .filter(row => classFilter === null || parseClass(row.Class) === classFilter)
      .filter(row => !subjectFilter || String(row.Subject || '').trim().toLowerCase() === subjectFilter)
      .sort((a, b) => new Date(b.SubmittedAt || 0).getTime() - new Date(a.SubmittedAt || 0).getTime());

    const seenIds = new Set();
    const orderedIds = [];
    rows.forEach(row => {
      String(row.IncorrectQuestionIds || '')
        .split(',')
        .map(id => id.trim())
        .filter(Boolean)
        .forEach(id => {
          if (!seenIds.has(id)) {
            seenIds.add(id);
            orderedIds.push(id);
          }
        });
    });

    const allQuestions = getAllQuestionsUnified();
    const byId = new Map(allQuestions.map(q => [String(q.questionId || q.id), q]));
    const questions = orderedIds.map(id => byId.get(id)).filter(Boolean).map(q => toPracticeItem(q));
    res.json({ questions });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load previous incorrect questions.' });
  }
});

app.get('/api/bookmarks', auth, (req, res) => {
  try {
    res.json({ bookmarks: getStudentBookmarks(req.student.id) });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load bookmarks.' });
  }
});

app.post('/api/bookmarks/toggle', auth, (req, res) => {
  try {
    const questionId = String(req.body?.questionId || '').trim();
    if (!questionId) return res.status(400).json({ error: 'Question ID is required.' });
    const map = readJsonObjectFile(BOOKMARKS_FILE);
    const existing = Array.isArray(map[req.student.id]) ? map[req.student.id] : [];
    const index = existing.findIndex(item => String(item.questionId) === questionId);
    let bookmarked = false;
    if (index >= 0) {
      existing.splice(index, 1);
    } else {
      const live = adminStore.getQuestionById(questionId) || getAllQuestionsUnified().find(q => String(q.id) === questionId);
      if (!live) return res.status(404).json({ error: 'Question not found.' });
      if (!hasStudentSubmittedQuestion(req.student.id, live)) {
        return res.status(403).json({ error: 'Submit an exam containing this question before bookmarking it.' });
      }
      existing.unshift(toPracticeItem(live, { bookmarkedAt: new Date().toISOString() }));
      bookmarked = true;
    }
    map[req.student.id] = existing;
    writeJsonObjectFile(BOOKMARKS_FILE, map);
    res.json({ bookmarked, bookmarks: getStudentBookmarks(req.student.id) });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not update bookmark.' });
  }
});

app.post('/api/bookmarks/bulk', auth, (req, res) => {
  try {
    const ids = Array.isArray(req.body?.questionIds) ? req.body.questionIds.map(id => String(id).trim()).filter(Boolean) : [];
    if (!ids.length) return res.json({ added: 0, bookmarks: getStudentBookmarks(req.student.id) });
    const map = readJsonObjectFile(BOOKMARKS_FILE);
    const existing = Array.isArray(map[req.student.id]) ? map[req.student.id] : [];
    const existingIds = new Set(existing.map(item => String(item.questionId)));
    const byId = new Map(getAllQuestionsUnified().map(q => [String(q.questionId || q.id), q]));
    let added = 0;
    ids.forEach(id => {
      if (existingIds.has(id)) return;
      const live = byId.get(id);
      if (!live || !hasStudentSubmittedQuestion(req.student.id, live)) return;
      existing.unshift(toPracticeItem(live, { bookmarkedAt: new Date().toISOString() }));
      existingIds.add(id);
      added += 1;
    });
    map[req.student.id] = existing;
    writeJsonObjectFile(BOOKMARKS_FILE, map);
    res.json({ added, bookmarks: getStudentBookmarks(req.student.id) });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not save bookmarks.' });
  }
});

app.get('/api/config/performance', (req, res) => {
  try {
    const config = readPerformanceConfig();
    res.json({ ...config, requiresAdminKey: Boolean(process.env.ADMIN_KEY) });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load performance configuration.' });
  }
});

function resolveAdminPrincipal(req) {
  const configuredKey = String(process.env.ADMIN_KEY || '');
  const providedKey = String(req.headers['x-admin-key'] || '');
  if (configuredKey && providedKey) {
    const expectedBuf = Buffer.from(configuredKey, 'utf8');
    const providedBuf = Buffer.from(providedKey, 'utf8');
    if (expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf)) {
      return {
        adminId: 'env-super-admin',
        name: 'Root Administrator',
        roleName: 'super_admin',
        permissions: ['*']
      };
    }
  }
  const adminTokenHeader = String(req.headers['x-admin-token'] || '');
  const bearerToken = String(req.headers.authorization || '').startsWith('AdminBearer ')
    ? String(req.headers.authorization).slice('AdminBearer '.length).trim()
    : '';
  const token = adminTokenHeader || bearerToken;
  if (token && adminSessions.has(token)) {
    return adminSessions.get(token);
  }
  return null;
}

function requireAdminAuth(requiredPermission = '') {
  return (req, res, next) => {
    const principal = resolveAdminPrincipal(req);
    if (!principal) {
      return res.status(403).json({
        error: 'Valid administrator authentication (ADMIN_KEY or Admin role login) is required.'
      });
    }
    if (
      requiredPermission &&
      !principal.permissions.includes('*') &&
      !principal.permissions.includes(requiredPermission)
    ) {
      return res.status(403).json({
        error: `Access denied. Role "${principal.roleName}" lacks permission "${requiredPermission}".`
      });
    }
    req.admin = principal;
    next();
  };
}

function requireAdminStrict(req, res, next) {
  return requireAdminAuth('*')(req, res, next);
}

app.put('/api/admin/performance-config', requireAdminAuth('*'), (req, res) => {
  try {
    const saved = writePerformanceConfig(req.body);
    subscriptionStore.logAudit({ actorType: 'admin', actorId: req.admin.adminId, action: 'PERFORMANCE_CONFIG_UPDATED', details: saved });
    res.json({ ...saved, requiresAdminKey: true });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not save performance configuration.' });
  }
});

app.post('/api/admin/performance-config/reset', requireAdminAuth('*'), (req, res) => {
  try {
    const saved = writePerformanceConfig(cloneDefaultPerformanceConfig());
    subscriptionStore.logAudit({ actorType: 'admin', actorId: req.admin.adminId, action: 'PERFORMANCE_CONFIG_RESET', details: saved });
    res.json({ ...saved, requiresAdminKey: true });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not reset performance configuration.' });
  }
});

app.get('/api/admin/download/:filename', (req, res) => {
  const configuredKey = process.env.ADMIN_KEY;
  const providedKey = String(req.headers['x-admin-key'] || req.query.adminKey || '');
  if (!configuredKey || providedKey !== configuredKey) {
    return res.status(403).json({ error: 'Valid ADMIN_KEY is required to download administrator workbooks.' });
  }

  const allowedFiles = ['accounts.xlsx', 'results.xlsx', 'questions.xlsx'];
  const fileName = req.params.filename;

  if (!allowedFiles.includes(fileName)) {
    return res.status(400).json({ error: 'Invalid file name' });
  }

  const filePath = path.join(DATA, fileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found yet' });
  }

  res.download(filePath);
});

app.get('/api/plans', (req, res) => {
  try {
    const razorpay = getRazorpayConfig();
    const viewer = getOptionalStudent(req);
    const subscription = viewer ? subscriptionStore.getUserSubscriptionSummary(viewer.id) : null;
    const plans = subscriptionStore.listPlans({ includeInactive: false });
    res.json({
      plans,
      subscription,
      paymentGateway: {
        provider: 'razorpay',
        configured: razorpay.configured,
        keyId: razorpay.configured ? razorpay.keyId : ''
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load subscription plans.' });
  }
});

app.get('/api/subscription/me', auth, (req, res) => {
  try {
    subscriptionStore.syncUser(req.student);
    const razorpay = getRazorpayConfig();
    const subscription = subscriptionStore.getUserSubscriptionSummary(req.student.id);
    const plans = subscriptionStore.listPlans({ includeInactive: false });
    const payments = subscriptionStore.getUserPayments(req.student.id);
    res.json({
      subscription,
      plans,
      payments,
      paymentGateway: {
        provider: 'razorpay',
        configured: razorpay.configured,
        keyId: razorpay.configured ? razorpay.keyId : ''
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load subscription details.' });
  }
});

app.get('/api/payments/history', auth, (req, res) => {
  try {
    const payments = subscriptionStore.getUserPayments(req.student.id);
    res.json({ payments });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load payment history.' });
  }
});

app.post('/api/payments/create-order', auth, async (req, res) => {
  try {
    const planId = String(req.body?.planId || '').trim();
    if (!planId) return res.status(400).json({ error: 'Please select a subscription plan.' });
    const plan = subscriptionStore.getPlanById(planId);
    if (!plan || !plan.activeStatus) {
      return res.status(404).json({ error: 'Selected subscription plan is not active.' });
    }
    if (!(Number(plan.priceInr) > 0) || !(Number(plan.durationDays) > 0)) {
      return res.status(400).json({ error: 'Only paid subscription plans require checkout.' });
    }

    const razorpay = getRazorpayConfig();
    if (!razorpay.configured) {
      return res.status(503).json({
        error: 'Razorpay credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to process live/test payments.',
        code: 'PAYMENT_NOT_CONFIGURED'
      });
    }

    subscriptionStore.syncUser(req.student);
    const amountInr = Math.round(Number(plan.priceInr));
    const amountPaise = amountInr * 100;
    const receipt = `ob_${req.student.id.slice(0, 8)}_${Date.now().toString(36)}`.slice(0, 40);
    const order = await createRazorpayOrder({
      amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        userId: req.student.id,
        planId: plan.planId,
        planName: plan.planName
      }
    });

    const pendingRecord = subscriptionStore.createPendingOrderPayment({
      userId: req.student.id,
      planId: plan.planId,
      providerOrderId: order.id,
      amountInr,
      amountPaise,
      currency: order.currency || 'INR',
      provider: 'razorpay'
    });

    subscriptionStore.logAudit({
      actorType: 'student',
      actorId: req.student.id,
      targetUserId: req.student.id,
      action: 'PAYMENT_ORDER_CREATED',
      details: { orderId: order.id, planId: plan.planId, amountInr }
    });

    res.json({
      keyId: razorpay.keyId,
      paymentId: pendingRecord.paymentId,
      plan,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency || 'INR'
      },
      prefill: {
        name: req.student.name,
        email: req.student.email,
        contact: req.student.mobile || ''
      }
    });
  } catch (e) {
    res.status(502).json({ error: e.message || 'Could not initialize payment order.' });
  }
});

app.post('/api/payments/verify', auth, async (req, res) => {
  try {
    const orderId = String(req.body?.orderId || req.body?.razorpay_order_id || '').trim();
    const paymentId = String(req.body?.paymentId || req.body?.razorpay_payment_id || '').trim();
    const signature = String(req.body?.signature || req.body?.razorpay_signature || '').trim();

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ error: 'Order ID, payment ID, and cryptographic signature are required for verification.' });
    }

    const razorpay = getRazorpayConfig();
    if (!razorpay.configured) {
      return res.status(503).json({ error: 'Payment gateway secrets are not configured on the server.', code: 'PAYMENT_NOT_CONFIGURED' });
    }

    const existing = subscriptionStore.getPaymentByOrderId(orderId);
    if (!existing) {
      return res.status(404).json({ error: 'Payment order record not found.' });
    }
    if (existing.userId !== req.student.id) {
      return res.status(403).json({ error: 'You are not authorized to verify another student\'s payment order.' });
    }
    if (existing.paymentStatus === 'captured') {
      return res.json({
        status: 'active',
        alreadyProcessed: true,
        payment: existing,
        subscription: subscriptionStore.getUserSubscriptionSummary(req.student.id)
      });
    }

    const signatureValid = verifyRazorpayPaymentSignature({ orderId, paymentId, signature }, razorpay.keySecret);
    if (!signatureValid) {
      subscriptionStore.markPaymentFailed({
        orderId,
        providerPaymentId: paymentId,
        reason: 'Invalid Razorpay payment signature.',
        rawPayload: { orderId, paymentId },
        actorType: 'system'
      });
      return res.status(400).json({ error: 'Payment verification failed: invalid payment signature.' });
    }

    const gatewayPayment = await fetchRazorpayPayment(paymentId);
    if (
      String(gatewayPayment.order_id || '') !== orderId ||
      Number(gatewayPayment.amount) !== Number(existing.amountPaise) ||
      String(gatewayPayment.currency || 'INR').toUpperCase() !== String(existing.currency || 'INR').toUpperCase()
    ) {
      subscriptionStore.markPaymentFailed({
        orderId,
        providerPaymentId: paymentId,
        reason: 'Gateway order, amount, or currency mismatch.',
        rawPayload: gatewayPayment,
        actorType: 'system'
      });
      return res.status(400).json({ error: 'Payment amount or order mismatch detected during server verification.' });
    }

    const gatewayStatus = String(gatewayPayment.status || '').toLowerCase();
    if (gatewayStatus === 'captured') {
      const activated = subscriptionStore.activateSubscriptionForPayment({
        orderId,
        providerPaymentId: paymentId,
        signatureVerified: true,
        rawPayload: gatewayPayment,
        actorType: 'student',
        actorId: req.student.id
      });
      return res.json({
        status: 'active',
        alreadyProcessed: activated.alreadyProcessed,
        payment: activated.payment,
        activatedSubscription: activated.subscription,
        subscription: subscriptionStore.getUserSubscriptionSummary(req.student.id)
      });
    }

    if (gatewayStatus === 'authorized' || gatewayStatus === 'created') {
      const pendingPayment = subscriptionStore.markPaymentPending({
        orderId,
        providerPaymentId: paymentId,
        rawPayload: gatewayPayment
      });
      return res.status(202).json({
        status: 'pending',
        message: 'Payment is authorized and awaiting final confirmation from the bank/webhook.',
        payment: pendingPayment,
        subscription: subscriptionStore.getUserSubscriptionSummary(req.student.id)
      });
    }

    const failedPayment = subscriptionStore.markPaymentFailed({
      orderId,
      providerPaymentId: paymentId,
      reason: gatewayPayment.error_description || `Gateway returned status: ${gatewayStatus || 'unknown'}`,
      rawPayload: gatewayPayment,
      actorType: 'system'
    });
    return res.status(400).json({
      status: 'failed',
      error: failedPayment?.failureReason || 'Payment did not succeed.',
      payment: failedPayment
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not verify payment.' });
  }
});

app.get('/api/payments/status/:orderId', auth, async (req, res) => {
  try {
    const orderId = String(req.params.orderId || '').trim();
    let payment = subscriptionStore.getPaymentByOrderId(orderId);
    if (!payment) return res.status(404).json({ error: 'Payment order not found.' });
    if (payment.userId !== req.student.id) {
      return res.status(403).json({ error: 'You are not authorized to inspect another student\'s payment.' });
    }

    const razorpay = getRazorpayConfig();
    if (payment.paymentStatus === 'pending' && payment.providerPaymentId && razorpay.configured) {
      try {
        const gatewayPayment = await fetchRazorpayPayment(payment.providerPaymentId);
        const gatewayStatus = String(gatewayPayment.status || '').toLowerCase();
        if (
          gatewayStatus === 'captured' &&
          String(gatewayPayment.order_id || '') === orderId &&
          Number(gatewayPayment.amount) === Number(payment.amountPaise)
        ) {
          const activated = subscriptionStore.activateSubscriptionForPayment({
            orderId,
            providerPaymentId: payment.providerPaymentId,
            signatureVerified: true,
            rawPayload: gatewayPayment,
            actorType: 'system',
            actorId: req.student.id
          });
          payment = activated.payment;
        } else if (gatewayStatus === 'failed') {
          payment = subscriptionStore.markPaymentFailed({
            orderId,
            providerPaymentId: payment.providerPaymentId,
            reason: gatewayPayment.error_description || 'Payment failed at gateway.',
            rawPayload: gatewayPayment,
            actorType: 'system'
          });
        }
      } catch {
        // Keep current persisted status if transient gateway poll fails.
      }
    }

    res.json({
      payment,
      subscription: subscriptionStore.getUserSubscriptionSummary(req.student.id)
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not check payment status.' });
  }
});

app.post('/api/payments/webhook', (req, res) => {
  try {
    const razorpay = getRazorpayConfig();
    if (!razorpay.webhookConfigured) {
      return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.' });
    }
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = req.rawBody;
    if (!verifyRazorpayWebhookSignature({ rawBody, signature }, razorpay.webhookSecret)) {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    const payload = req.body || {};
    const eventType = String(payload.event || '').trim();
    const headerEventId = String(req.headers['x-razorpay-event-id'] || '').trim();
    const paymentEntity = payload?.payload?.payment?.entity || {};
    const orderEntity = payload?.payload?.order?.entity || {};
    const refundEntity = payload?.payload?.refund?.entity || {};
    const orderId = String(paymentEntity.order_id || orderEntity.id || '').trim();
    const providerPaymentId = String(paymentEntity.id || refundEntity.payment_id || '').trim();
    const eventId = headerEventId || `${eventType}:${orderId || providerPaymentId || crypto.createHash('sha256').update(rawBody).digest('hex')}`;

    if (subscriptionStore.hasProcessedWebhook(eventId)) {
      return res.json({ received: true, duplicate: true });
    }

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      if (orderId && providerPaymentId) {
        const existing = subscriptionStore.getPaymentByOrderId(orderId);
        const amountPaise = Number(paymentEntity.amount || orderEntity.amount_paid || 0);
        if (existing && Number(existing.amountPaise) === amountPaise) {
          subscriptionStore.activateSubscriptionForPayment({
            orderId,
            providerPaymentId,
            signatureVerified: true,
            rawPayload: payload,
            actorType: 'webhook',
            actorId: eventId
          });
        }
      }
    } else if (eventType === 'payment.failed') {
      if (orderId) {
        subscriptionStore.markPaymentFailed({
          orderId,
          providerPaymentId,
          reason: paymentEntity.error_description || paymentEntity.error_reason || 'Payment failed webhook received.',
          rawPayload: payload,
          actorType: 'webhook'
        });
      }
    } else if (eventType === 'refund.processed' || eventType === 'payment.refunded') {
      const refundedPaymentId = String(refundEntity.payment_id || paymentEntity.id || '').trim();
      const refundId = String(refundEntity.id || '').trim();
      const refundAmountPaise = Number(refundEntity.amount || paymentEntity.amount_refunded || paymentEntity.amount || 0);
      const refundStatus = String(refundEntity.status || 'processed');
      if (refundedPaymentId) {
        subscriptionStore.recordRefundByPaymentId({
          providerPaymentId: refundedPaymentId,
          refundId,
          refundAmountPaise,
          refundStatus,
          rawPayload: payload
        });
      }
    }

    subscriptionStore.recordWebhookEvent({
      eventId,
      provider: 'razorpay',
      eventType,
      providerOrderId: orderId,
      providerPaymentId,
      payload
    });

    res.json({ received: true, duplicate: false });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Webhook processing error.' });
  }
});

app.get('/api/admin/auth-check', requireAdminAuth('dashboard:read'), (req, res) => {
  res.json({ ok: true, admin: req.admin });
});

app.post('/api/admin/auth/login', (req, res) => {
  try {
    const { adminKey, email, password } = req.body || {};
    let principal = null;

    if (adminKey !== undefined && String(adminKey).trim() !== '') {
      const configuredKey = String(process.env.ADMIN_KEY || '');
      if (!configuredKey) {
        return res.status(403).json({ error: 'ADMIN_KEY is not configured on the server.' });
      }
      const expectedBuf = Buffer.from(configuredKey, 'utf8');
      const providedBuf = Buffer.from(String(adminKey), 'utf8');
      if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
        return res.status(403).json({ error: 'Invalid administrator passcode.' });
      }
      principal = {
        adminId: 'env-super-admin',
        name: 'Root Administrator',
        email: 'admin@olympiq.local',
        roleName: 'super_admin',
        permissions: ['*']
      };
    } else if (email && password) {
      principal = adminStore.authenticateAdminAccount(email, password);
      if (!principal) {
        return res.status(401).json({ error: 'Invalid administrator email or password.' });
      }
    } else {
      return res.status(400).json({ error: 'Provide either ADMIN_KEY or administrator email and password.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, principal);
    res.json({ token, admin: principal });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Admin login failed.' });
  }
});

app.post('/api/admin/auth/logout', (req, res) => {
  const token = String(req.headers['x-admin-token'] || '');
  if (token) adminSessions.delete(token);
  res.json({ ok: true });
});

app.get('/api/admin/auth/me', requireAdminAuth('dashboard:read'), (req, res) => {
  res.json({ admin: req.admin });
});

app.get('/api/admin/roles', requireAdminAuth('*'), (req, res) => {
  try {
    res.json({
      roles: adminStore.listAdminRoles(),
      accounts: adminStore.listAdminAccounts()
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load admin roles.' });
  }
});

app.post('/api/admin/accounts', requireAdminAuth('*'), (req, res) => {
  try {
    const account = adminStore.createAdminAccount({
      ...(req.body || {}),
      actorId: req.admin.adminId
    });
    res.status(201).json({ account, accounts: adminStore.listAdminAccounts() });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not create admin account.' });
  }
});

app.patch('/api/admin/accounts/:adminId', requireAdminAuth('*'), (req, res) => {
  try {
    const adminId = decodeURIComponent(req.params.adminId || '').trim();
    const account = adminStore.updateAdminAccountStatus(adminId, req.body || {}, req.admin.adminId);
    res.json({ account, accounts: adminStore.listAdminAccounts() });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update admin account.' });
  }
});

app.get('/api/admin/dashboard', requireAdminAuth('dashboard:read'), (req, res) => {
  try {
    res.json(adminStore.getAdminDashboardMetrics());
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load admin dashboard.' });
  }
});

app.get('/api/admin/catalog', requireAdminAuth('catalog:read'), (req, res) => {
  try {
    res.json(adminStore.getCatalogOverview());
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load catalog.' });
  }
});

app.patch('/api/admin/classes/:classNumber', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const updated = adminStore.updateClassStatus(req.params.classNumber, Boolean(req.body?.activeStatus), req.admin.adminId);
    res.json({ classItem: updated, catalog: adminStore.getCatalogOverview() });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update class status.' });
  }
});

app.post('/api/admin/olympiads', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const olympiad = adminStore.saveOlympiadCategory(req.body || {}, { actorId: req.admin.adminId });
    res.status(201).json({ olympiad, catalog: adminStore.getCatalogOverview() });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not create Olympiad category.' });
  }
});

app.put('/api/admin/olympiads/:categoryId', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const categoryId = decodeURIComponent(req.params.categoryId || '').trim();
    const olympiad = adminStore.saveOlympiadCategory(req.body || {}, { categoryId, actorId: req.admin.adminId });
    res.json({ olympiad, catalog: adminStore.getCatalogOverview() });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update Olympiad category.' });
  }
});

app.post('/api/admin/subjects/assign', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const catalog = adminStore.assignSubjectToClass(req.body || {}, req.admin.adminId);
    res.status(201).json({ catalog });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not assign subject.' });
  }
});

app.post('/api/admin/chapters', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const catalog = adminStore.addChapterToClassSubject(req.body || {}, req.admin.adminId);
    res.status(201).json({ catalog });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not add chapter.' });
  }
});

app.delete('/api/admin/chapters/:chapterId', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const catalog = adminStore.deleteChapter(decodeURIComponent(req.params.chapterId || ''), req.admin.adminId);
    res.json({ catalog });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not delete chapter.' });
  }
});

app.get('/api/admin/lessons', requireAdminAuth('catalog:read'), (req, res) => {
  try {
    const lessons = adminStore.listInteractiveLessons({
      classNumber: req.query.class,
      subject: req.query.subject,
      publishedOnly: false
    });
    res.json({ lessons });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load interactive lessons.' });
  }
});

app.post('/api/admin/lessons', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const lesson = adminStore.saveInteractiveLesson(req.body || {}, { actorId: req.admin.adminId });
    res.status(201).json({ lesson });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not create interactive lesson.' });
  }
});

app.put('/api/admin/lessons/:lessonId', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const lessonId = decodeURIComponent(req.params.lessonId || '').trim();
    const lesson = adminStore.saveInteractiveLesson(req.body || {}, { lessonId, actorId: req.admin.adminId });
    res.json({ lesson });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update interactive lesson.' });
  }
});

app.delete('/api/admin/lessons/:lessonId', requireAdminAuth('catalog:write'), (req, res) => {
  try {
    const lessonId = decodeURIComponent(req.params.lessonId || '').trim();
    const out = adminStore.deleteInteractiveLesson(lessonId, req.admin.adminId);
    res.json(out);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not delete interactive lesson.' });
  }
});

app.get('/api/admin/questions', requireAdminAuth('questions:read'), (req, res) => {
  try {
    const data = adminStore.listQuestions({
      classNumber: req.query.class,
      olympiad: req.query.olympiad,
      subject: req.query.subject,
      chapter: req.query.chapter,
      difficulty: req.query.difficulty,
      questionType: req.query.questionType,
      publicationStatus: req.query.status,
      query: req.query.q,
      limit: req.query.limit || 500,
      offset: req.query.offset || 0
    });
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load questions.' });
  }
});

app.get('/api/admin/questions/template', requireAdminAuth('questions:read'), (req, res) => {
  try {
    const wb = XLSX.utils.book_new();
    const sampleRows = [
      {
        Class: 5,
        Olympiad: 'NSO',
        Subject: 'Science',
        Chapter: 'Force & Motion',
        Topic: 'Units of Force',
        'Question Type': 'single_mcq',
        Question: 'What is the SI unit of force?',
        'Option A': 'Joule',
        'Option B': 'Newton',
        'Option C': 'Watt',
        'Option D': 'Pascal',
        'Correct Answer': 'B',
        Explanation: 'Force is measured in Newton (N), named after Sir Isaac Newton.',
        'Difficulty Level': 'easy',
        Marks: 1,
        'Negative Marks': 0,
        'Image URL': '',
        'Diagram URL': '',
        'Source or Author': 'OlympIQ Editorial',
        'Publication Status': 'published'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    XLSX.utils.book_append_sheet(wb, ws, 'QuestionsTemplate');
    const guide = XLSX.utils.json_to_sheet([
      { Column: 'Class', Required: 'Yes', Notes: 'Integer from 1 to 12' },
      { Column: 'Olympiad', Required: 'No', Notes: 'e.g. IMO, NSO, IEO, IGKO, ISSO, ICO' },
      { Column: 'Subject', Required: 'Yes', Notes: 'e.g. Mathematics, Physics, English' },
      { Column: 'Chapter', Required: 'No', Notes: 'Chapter name for chapter analytics and Auto Test rules' },
      { Column: 'Topic', Required: 'No', Notes: 'Subtopic tag' },
      { Column: 'Question Type', Required: 'No', Notes: 'single_mcq (default), image_mcq, diagram_mcq, or multi_mcq' },
      { Column: 'Question', Required: 'Yes', Notes: 'Full question text' },
      { Column: 'Option A..D', Required: 'Yes', Notes: 'All four options are required' },
      { Column: 'Correct Answer', Required: 'Yes', Notes: 'A, B, C, or D (comma-separated for multi_mcq)' },
      { Column: 'Explanation', Required: 'No', Notes: 'Displayed in Detailed Answer Review' },
      { Column: 'Difficulty Level', Required: 'No', Notes: 'easy, medium (default), or hard' },
      { Column: 'Marks', Required: 'No', Notes: 'Positive number (default 1)' },
      { Column: 'Negative Marks', Required: 'No', Notes: '0 or positive number (default 0)' },
      { Column: 'Image URL', Required: 'No', Notes: 'HTTPS link or /questions/filename.jpg (required for image_mcq)' },
      { Column: 'Diagram URL', Required: 'No', Notes: 'Optional secondary diagram URL (or used for diagram_mcq)' },
      { Column: 'Source or Author', Required: 'No', Notes: 'Optional author or book reference' },
      { Column: 'Publication Status', Required: 'No', Notes: 'published (default) or draft' }
    ]);
    XLSX.utils.book_append_sheet(wb, guide, 'FieldGuide');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="olympiq-questions-template.xlsx"');
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not generate template workbook.' });
  }
});

app.get('/api/admin/questions/export', requireAdminAuth('questions:read'), (req, res) => {
  try {
    const format = String(req.query.format || 'xlsx').trim().toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const { questions } = adminStore.listQuestions({
      classNumber: req.query.class,
      olympiad: req.query.olympiad,
      subject: req.query.subject,
      chapter: req.query.chapter,
      difficulty: req.query.difficulty,
      questionType: req.query.questionType,
      publicationStatus: req.query.status,
      query: req.query.q,
      limit: 5000
    });
    const rows = questions.map(q => ({
      'Question ID': q.questionId,
      Class: q.classNumber,
      Olympiad: q.olympiad,
      Subject: q.subject,
      Chapter: q.chapter,
      Topic: q.topic,
      'Question Type': q.questionType,
      Question: q.questionText,
      'Option A': q.optionA,
      'Option B': q.optionB,
      'Option C': q.optionC,
      'Option D': q.optionD,
      'Correct Answer': q.correctAnswer,
      Explanation: q.explanation,
      'Difficulty Level': q.difficulty,
      Marks: q.marks,
      'Negative Marks': q.negativeMarks,
      'Image URL': q.imageUrl,
      'Diagram URL': q.diagramUrl,
      'Source or Author': q.sourceAuthor,
      'Publication Status': q.publicationStatus,
      'Created Date': q.createdAt,
      'Updated Date': q.updatedAt
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    if (format === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(ws);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="olympiq-questions-export.csv"');
      return res.send(csv);
    }
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="olympiq-questions-export.xlsx"');
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not export questions.' });
  }
});

app.get('/api/admin/questions/:questionId', requireAdminAuth('questions:read'), (req, res) => {
  try {
    const q = adminStore.getQuestionById(decodeURIComponent(req.params.questionId || ''));
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    res.json({ question: q });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/admin/questions', requireAdminAuth('questions:write'), (req, res) => {
  try {
    const question = adminStore.createQuestion(req.body || {}, req.admin.adminId);
    res.status(201).json({ question });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not create question.' });
  }
});

app.put('/api/admin/questions/:questionId', requireAdminAuth('questions:write'), (req, res) => {
  try {
    const question = adminStore.updateQuestion(decodeURIComponent(req.params.questionId || ''), req.body || {}, req.admin.adminId);
    res.json({ question });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update question.' });
  }
});

app.post('/api/admin/questions/:questionId/duplicate', requireAdminAuth('questions:write'), (req, res) => {
  try {
    const question = adminStore.duplicateQuestion(decodeURIComponent(req.params.questionId || ''), req.admin.adminId);
    res.status(201).json({ question });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not duplicate question.' });
  }
});

app.delete('/api/admin/questions/:questionId', requireAdminAuth('questions:write'), (req, res) => {
  try {
    const result = adminStore.deleteQuestion(decodeURIComponent(req.params.questionId || ''), req.admin.adminId);
    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not delete question.' });
  }
});

app.post('/api/admin/questions/import/preview', requireAdminAuth('questions:write'), (req, res) => {
  try {
    let rows = Array.isArray(req.body?.rows) ? req.body.rows : null;
    if (!rows && req.body?.fileBase64) {
      const cleanBase64 = String(req.body.fileBase64).replace(/^data:[^;]+;base64,/, '');
      const buf = Buffer.from(cleanBase64, 'base64');
      const wb = XLSX.read(buf, { type: 'buffer' });
      const sheetName = wb.SheetNames.find(n => /^questionbank$/i.test(n) || /^questions$/i.test(n)) || wb.SheetNames[0];
      const sheet = wb.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json(sheet, { defval: '' }).map((r, idx) => ({ ...r, rowNumber: idx + 2 }));
    }
    if (!Array.isArray(rows) || !rows.length) {
      return res.status(400).json({ error: 'Uploaded file contains no question rows.' });
    }
    const preview = adminStore.previewBulkQuestions(rows);
    res.json(preview);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not parse uploaded Excel or CSV file.' });
  }
});

app.post('/api/admin/questions/import/commit', requireAdminAuth('questions:write'), (req, res) => {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length) return res.status(400).json({ error: 'No rows provided for import.' });
    const result = adminStore.commitBulkQuestions(rows, req.admin.adminId);
    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not import questions.' });
  }
});

app.post('/api/admin/questions/sync-folder', requireAdminAuth('questions:write'), (req, res) => {
  try {
    const force = Boolean(req.body?.force);
    const summaries = syncQuestionBankWorkbooksInDir(DATA, { force });
    res.json({ summaries });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not sync folder workbooks.' });
  }
});

app.get('/api/admin/mock-tests', requireAdminAuth('tests:read'), (req, res) => {
  try {
    const tests = adminStore.listMockTests({
      classNumber: req.query.class,
      olympiad: req.query.olympiad,
      subject: req.query.subject,
      includeUnpublished: true
    });
    res.json({ tests });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load mock tests.' });
  }
});

app.get('/api/admin/mock-tests/:testId', requireAdminAuth('tests:read'), (req, res) => {
  try {
    const test = adminStore.getMockTestById(decodeURIComponent(req.params.testId || ''), { includeQuestions: true });
    if (!test) return res.status(404).json({ error: 'Mock test not found.' });
    res.json({ test });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/admin/mock-tests/auto-select', requireAdminAuth('tests:write'), (req, res) => {
  try {
    const selected = adminStore.selectAutomaticQuestions(req.body || {});
    res.json({ questions: selected, count: selected.length });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not auto-select questions.' });
  }
});

app.post('/api/admin/mock-tests', requireAdminAuth('tests:write'), (req, res) => {
  try {
    const test = adminStore.saveMockTest(req.body || {}, { actorId: req.admin.adminId });
    res.status(201).json({ test, tests: adminStore.listMockTests({ includeUnpublished: true }) });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not create mock test.' });
  }
});

app.put('/api/admin/mock-tests/:testId', requireAdminAuth('tests:write'), (req, res) => {
  try {
    const testId = decodeURIComponent(req.params.testId || '').trim();
    const test = adminStore.saveMockTest(req.body || {}, { testId, actorId: req.admin.adminId });
    res.json({ test, tests: adminStore.listMockTests({ includeUnpublished: true }) });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update mock test.' });
  }
});

app.delete('/api/admin/mock-tests/:testId', requireAdminAuth('tests:write'), (req, res) => {
  try {
    const result = adminStore.deleteMockTest(decodeURIComponent(req.params.testId || ''), req.admin.adminId);
    res.json({ ...result, tests: adminStore.listMockTests({ includeUnpublished: true }) });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not delete mock test.' });
  }
});

app.get('/api/admin/students/:userId', requireAdminAuth('results:read'), (req, res) => {
  try {
    const profile = adminStore.getAdminStudentProfile(decodeURIComponent(req.params.userId || ''));
    res.json(profile);
  } catch (e) {
    res.status(404).json({ error: e.message || 'Student not found.' });
  }
});

app.get('/api/admin/results', requireAdminAuth('results:read'), (req, res) => {
  try {
    const results = adminStore.listAdminResults({
      classNumber: req.query.class,
      olympiad: req.query.olympiad,
      subject: req.query.subject,
      testId: req.query.testId,
      date: req.query.date,
      studentQuery: req.query.q,
      subscriptionStatus: req.query.subscriptionStatus || 'all'
    });
    res.json({ results });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load results.' });
  }
});

app.get('/api/admin/results/export', requireAdminAuth('results:read'), (req, res) => {
  try {
    const format = String(req.query.format || 'xlsx').trim().toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const results = adminStore.listAdminResults({
      classNumber: req.query.class,
      olympiad: req.query.olympiad,
      subject: req.query.subject,
      testId: req.query.testId,
      date: req.query.date,
      studentQuery: req.query.q,
      subscriptionStatus: req.query.subscriptionStatus || 'all'
    });
    const rows = results.map(r => ({
      'Attempt ID': r.attemptId,
      'Student Name': r.studentName,
      'Student Email': r.studentEmail,
      'Account Type': r.isGuest ? 'Guest' : 'Registered',
      'Subscription Status': r.subscriptionStatus,
      Class: r.classNumber,
      Olympiad: r.olympiad,
      Subject: r.subject,
      'Exam Name': r.examName,
      'Total Questions': r.totalQuestions,
      Attempted: r.attempted,
      Correct: r.correct,
      Wrong: r.wrong,
      Unattempted: r.unattempted,
      'Marks Obtained': r.marksObtained,
      'Total Marks': r.totalMarks,
      'Negative Deducted': r.negativeDeducted,
      Percentage: r.percentage,
      Grade: r.grade,
      'Performance Label': r.performanceLabel,
      'Time Taken (s)': r.timeTakenSeconds ?? '',
      'Submitted At': r.submittedAt
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    if (format === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(ws);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="olympiq-results-export.csv"');
      return res.send(csv);
    }
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="olympiq-results-export.xlsx"');
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not export results.' });
  }
});

app.get('/api/admin/overview', requireAdminAuth('*'), (req, res) => {
  try {
    const plans = subscriptionStore.listPlans({ includeInactive: true });
    const tests = adminStore.listMockTests({ includeUnpublished: true });
    const subscribers = subscriptionStore.listAdminSubscribers({ status: 'all' });
    const users = subscriptionStore.listAdminUsers('');
    const payments = subscriptionStore.listAdminPayments({ status: 'all' });
    const auditLogs = subscriptionStore.listAuditLogs(150);
    res.json({
      plans,
      tests,
      subscribers,
      users,
      payments,
      auditLogs,
      counts: {
        activeSubscribers: subscribers.filter(s => s.status === 'active').length,
        expiredSubscribers: subscribers.filter(s => s.status === 'expired').length,
        capturedPayments: payments.filter(p => p.paymentStatus === 'captured').length,
        failedPayments: payments.filter(p => p.paymentStatus === 'failed').length,
        refundedPayments: payments.filter(p => p.paymentStatus === 'refunded' || p.paymentStatus === 'partially_refunded').length
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load admin subscription overview.' });
  }
});

app.post('/api/admin/plans', requireAdminStrict, (req, res) => {
  try {
    const plan = subscriptionStore.createOrUpdatePlan(req.body || {}, { actorId: 'admin' });
    res.status(201).json({ plan, plans: subscriptionStore.listPlans({ includeInactive: true }) });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not create plan.' });
  }
});

app.put('/api/admin/plans/:planId', requireAdminStrict, (req, res) => {
  try {
    const planId = decodeURIComponent(req.params.planId || '').trim();
    const plan = subscriptionStore.createOrUpdatePlan(req.body || {}, { planId, actorId: 'admin' });
    res.json({ plan, plans: subscriptionStore.listPlans({ includeInactive: true }) });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update plan.' });
  }
});

app.patch('/api/admin/test-access/:testId', requireAdminAuth('tests:write'), (req, res) => {
  try {
    const testId = decodeURIComponent(req.params.testId || '').trim();
    const updated = adminStore.saveMockTest(req.body || {}, { testId, actorId: req.admin.adminId });
    res.json({ test: updated, tests: adminStore.listMockTests({ includeUnpublished: true }) });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update test access.' });
  }
});

app.get('/api/admin/subscribers', requireAdminStrict, (req, res) => {
  try {
    const status = String(req.query.status || 'all').trim().toLowerCase();
    const query = String(req.query.q || '').trim();
    const subscribers = subscriptionStore.listAdminSubscribers({ status, query });
    res.json({ subscribers });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not list subscribers.' });
  }
});

app.get('/api/admin/users', requireAdminStrict, (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    const users = subscriptionStore.listAdminUsers(query);
    res.json({ users });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not list users.' });
  }
});

app.get('/api/admin/payments', requireAdminStrict, (req, res) => {
  try {
    const status = String(req.query.status || 'all').trim().toLowerCase();
    const query = String(req.query.q || '').trim();
    const payments = subscriptionStore.listAdminPayments({ status, query });
    res.json({ payments });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not list payments.' });
  }
});

app.get('/api/admin/audit-logs', requireAdminStrict, (req, res) => {
  try {
    const limit = Number(req.query.limit || 100);
    res.json({ auditLogs: subscriptionStore.listAuditLogs(limit) });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load audit logs.' });
  }
});

app.post('/api/admin/subscriptions/grant', requireAdminStrict, (req, res) => {
  try {
    const { userId, planId, durationDays, reason } = req.body || {};
    const granted = subscriptionStore.grantComplimentarySubscription({
      userId: String(userId || '').trim(),
      planId: String(planId || '').trim(),
      durationDays: Number(durationDays || 30),
      reason: String(reason || '').trim(),
      actorId: 'admin'
    });
    res.json({
      grantedSubscription: granted,
      subscription: subscriptionStore.getUserSubscriptionSummary(String(userId || '').trim())
    });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not grant complimentary access.' });
  }
});

app.post('/api/admin/subscriptions/:subscriptionId/revoke', requireAdminStrict, (req, res) => {
  try {
    const subscriptionId = decodeURIComponent(req.params.subscriptionId || '').trim();
    const reason = String(req.body?.reason || '').trim();
    const revoked = subscriptionStore.revokeSubscription({
      subscriptionId,
      reason,
      actorId: 'admin'
    });
    res.json({ subscription: revoked });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not revoke subscription.' });
  }
});

const server = app.listen(PORT, () => console.log(`Examly API running at http://localhost:${PORT}`));

async function handleShutdown(signal) {
  console.log(`[server] Received ${signal}, flushing pending Turso sync...`);
  try {
    await tursoSync.flush();
  } catch (err) {
    console.error('[turso] Shutdown flush failed:', err?.message || err);
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
