import crypto from 'node:crypto';

const DEFAULT_ROLES = [
  {
    roleId: 'role-super-admin',
    roleName: 'super_admin',
    description: 'Full access to Question Bank, Olympiads, Mock Tests, Students, Payments, Subscriptions & RBAC.',
    permissions: ['*'],
    isSystem: 1
  },
  {
    roleId: 'role-content-manager',
    roleName: 'content_manager',
    description: 'Manage Questions, Bulk Import/Export, Subjects, Chapters & Olympiad Categories.',
    permissions: ['dashboard:read', 'questions:read', 'questions:write', 'catalog:read', 'catalog:write'],
    isSystem: 1
  },
  {
    roleId: 'role-test-coordinator',
    roleName: 'test_coordinator',
    description: 'Build Mock Tests, configure exam patterns, and review Student Results.',
    permissions: ['dashboard:read', 'questions:read', 'catalog:read', 'tests:read', 'tests:write', 'results:read'],
    isSystem: 1
  }
];

const DEFAULT_OLYMPIADS = [
  {
    categoryId: 'olympiad-imo',
    code: 'IMO',
    name: 'International Mathematics Olympiad',
    description: 'Logical reasoning, mathematical concepts, and everyday Olympiad problem solving.',
    applicableClasses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    defaultDurationMinutes: 30,
    defaultMarksPerQuestion: 1,
    defaultNegativeMarks: 0
  },
  {
    categoryId: 'olympiad-nso',
    code: 'NSO',
    name: 'National Science Olympiad',
    description: 'Physics, Chemistry, Biology, Scientific inquiry, and Achievers Section.',
    applicableClasses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    defaultDurationMinutes: 30,
    defaultMarksPerQuestion: 1,
    defaultNegativeMarks: 0
  },
  {
    categoryId: 'olympiad-ieo',
    code: 'IEO',
    name: 'International English Olympiad',
    description: 'Grammar, vocabulary, comprehension, and spoken & written expression.',
    applicableClasses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    defaultDurationMinutes: 25,
    defaultMarksPerQuestion: 1,
    defaultNegativeMarks: 0
  },
  {
    categoryId: 'olympiad-igko',
    code: 'IGKO',
    name: 'International General Knowledge Olympiad',
    description: 'General awareness, current affairs, life skills, and environment studies.',
    applicableClasses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    defaultDurationMinutes: 20,
    defaultMarksPerQuestion: 1,
    defaultNegativeMarks: 0
  },
  {
    categoryId: 'olympiad-isso',
    code: 'ISSO',
    name: 'International Social Studies Olympiad',
    description: 'History, Geography, Civics, and Social Awareness.',
    applicableClasses: [3, 4, 5, 6, 7, 8, 9, 10],
    defaultDurationMinutes: 25,
    defaultMarksPerQuestion: 1,
    defaultNegativeMarks: 0
  },
  {
    categoryId: 'olympiad-ico',
    code: 'ICO',
    name: 'International Commerce Olympiad',
    description: 'Accountancy, Business Studies, and Economics for senior secondary classes.',
    applicableClasses: [11, 12],
    defaultDurationMinutes: 45,
    defaultMarksPerQuestion: 2,
    defaultNegativeMarks: 0.5
  }
];

const QUESTION_TYPES = new Set(['single_mcq', 'multi_mcq', 'image_mcq', 'diagram_mcq']);
const DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const PUB_STATUSES = new Set(['draft', 'published', 'archived']);

function safeJsonParse(text, fallback) {
  try {
    const parsed = JSON.parse(text);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function normalizeQuestionText(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function questionSignature(classNumber, subject, questionText) {
  return `${Number(classNumber)}::${String(subject || '').trim().toLowerCase()}::${normalizeQuestionText(questionText)}`;
}

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseClassValue(value) {
  const parsed = Number(String(value ?? '').trim().replace(/^class\s*/i, ''));
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 12 ? parsed : null;
}

function hashAdminPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

function verifyAdminPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(hash, 'hex');
  return candidate.length === target.length && crypto.timingSafeEqual(candidate, target);
}

export function normalizeQuestionType(raw) {
  const cleaned = String(raw || 'single_mcq').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (QUESTION_TYPES.has(cleaned)) return cleaned;
  if (cleaned.includes('image')) return 'image_mcq';
  if (cleaned.includes('diagram')) return 'diagram_mcq';
  if (cleaned.includes('multi')) return 'multi_mcq';
  return 'single_mcq';
}

export function validateQuestionInput(raw = {}, { requirePublishReady = true } = {}) {
  const errors = [];
  const classNumber = parseClassValue(raw.classNumber ?? raw.Class ?? raw.class);
  if (classNumber === null) errors.push('Class must be an integer between 1 and 12.');

  const subject = String(raw.subject ?? raw.Subject ?? '').trim();
  if (!subject) errors.push('Subject is required.');

  const olympiad = String(raw.olympiad ?? raw.Olympiad ?? '').trim();
  const chapter = String(raw.chapter ?? raw.Chapter ?? '').trim();
  const topic = String(raw.topic ?? raw.Topic ?? '').trim();
  const questionType = normalizeQuestionType(raw.questionType ?? raw.question_type ?? raw['Question Type']);
  const questionText = String(raw.questionText ?? raw.question_text ?? raw.Question ?? raw.question ?? '').trim();
  if (!questionText) errors.push('Question Text is required.');

  const optionA = String(raw.optionA ?? raw.option_a ?? raw.option_A ?? raw.options?.A ?? raw['Option A'] ?? '').trim();
  const optionB = String(raw.optionB ?? raw.option_b ?? raw.option_B ?? raw.options?.B ?? raw['Option B'] ?? '').trim();
  const optionC = String(raw.optionC ?? raw.option_c ?? raw.option_C ?? raw.options?.C ?? raw['Option C'] ?? '').trim();
  const optionD = String(raw.optionD ?? raw.option_d ?? raw.option_D ?? raw.options?.D ?? raw['Option D'] ?? '').trim();

  if (!optionA || !optionB || !optionC || !optionD) {
    errors.push('All four options (Option A, Option B, Option C, Option D) are required.');
  }

  const rawAnswer = String(raw.correctAnswer ?? raw.correct_answer ?? raw['Correct Answer'] ?? raw.Answer ?? raw.answer ?? '')
    .trim()
    .toUpperCase();
  let correctAnswer = '';
  if (questionType === 'multi_mcq') {
    const parts = [...new Set(rawAnswer.split(/[\s,;]+/).filter(Boolean))];
    if (!parts.length || parts.some(p => !['A', 'B', 'C', 'D'].includes(p))) {
      errors.push('Correct Answer for Multiple Correct must use A, B, C, or D.');
    } else {
      correctAnswer = parts.sort().join(',');
    }
  } else {
    if (!['A', 'B', 'C', 'D'].includes(rawAnswer)) {
      errors.push('Correct Answer must be A, B, C, or D.');
    } else {
      correctAnswer = rawAnswer;
    }
  }

  const difficultyRaw = String(raw.difficulty ?? raw.Difficulty ?? raw['Difficulty Level'] ?? 'medium').trim().toLowerCase();
  let mappedDifficulty = difficultyRaw;
  if (difficultyRaw === 'basic') mappedDifficulty = 'easy';
  else if (difficultyRaw === 'easy/medium' || difficultyRaw === 'moderate') mappedDifficulty = 'medium';
  else if (difficultyRaw === 'advanced' || difficultyRaw === 'hots' || difficultyRaw === 'medium/hard') mappedDifficulty = 'hard';
  const difficulty = DIFFICULTIES.has(mappedDifficulty) ? mappedDifficulty : (difficultyRaw ? '' : 'medium');
  if (!difficulty) errors.push('Difficulty must be easy, medium, or hard.');

  const marksVal = raw.marks ?? raw.Marks ?? 1;
  const marks = marksVal === '' ? 1 : Number(marksVal);
  if (!Number.isFinite(marks) || marks <= 0) errors.push('Marks must be greater than 0.');

  const negVal = raw.negativeMarks ?? raw.negative_marks ?? raw['Negative Marks'] ?? 0;
  const negativeMarks = negVal === '' ? 0 : Number(negVal);
  if (!Number.isFinite(negativeMarks) || negativeMarks < 0) errors.push('Negative Marks must be 0 or greater.');

  const explanation = String(raw.explanation ?? raw.Explanation ?? '').trim();
  const imageUrl = String(raw.imageUrl ?? raw.image_url ?? raw['Image URL'] ?? '').trim();
  const diagramUrl = String(raw.diagramUrl ?? raw.diagram_url ?? raw['Diagram URL'] ?? '').trim();
  const sourceAuthor = String(raw.sourceAuthor ?? raw.source_author ?? raw['Source or Author'] ?? raw.Author ?? '').trim();

  const pubRaw = String(raw.publicationStatus ?? raw.publication_status ?? raw['Publication Status'] ?? 'published').trim().toLowerCase();
  const publicationStatus = PUB_STATUSES.has(pubRaw) ? pubRaw : (pubRaw ? '' : 'published');
  if (!publicationStatus) errors.push('Publication Status must be draft, published, or archived.');

  if (requirePublishReady && publicationStatus === 'published') {
    if (questionType === 'image_mcq' && !imageUrl) {
      errors.push('Image-Based MCQ requires an Image URL before publishing.');
    }
    if (questionType === 'diagram_mcq' && !diagramUrl && !imageUrl) {
      errors.push('Diagram-Based MCQ requires a Diagram URL or Image URL before publishing.');
    }
  }

  return {
    errors,
    normalized: {
      classNumber,
      olympiad,
      subject,
      chapter,
      topic,
      questionType,
      questionText,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      explanation,
      difficulty: difficulty || 'medium',
      marks: Number.isFinite(marks) && marks > 0 ? marks : 1,
      negativeMarks: Number.isFinite(negativeMarks) && negativeMarks >= 0 ? negativeMarks : 0,
      imageUrl,
      diagramUrl,
      sourceAuthor,
      publicationStatus: publicationStatus || 'published'
    }
  };
}

export function createAdminStore(subscriptionStore) {
  const { db, runMigration, withTransaction, logAudit, getUserSubscriptionSummary, syncExpiredSubscriptions } = subscriptionStore;

  runMigration(
    '002',
    'admin_question_bank_and_tests',
    `
    CREATE TABLE IF NOT EXISTS system_meta (
      meta_key TEXT PRIMARY KEY,
      meta_value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Rebuild test_access to support Class 1..12 and multiple mock tests per class/subject
    PRAGMA foreign_keys = OFF;
    CREATE TABLE IF NOT EXISTS test_access_v2 (
      test_id TEXT PRIMARY KEY,
      class_number INTEGER NOT NULL CHECK (class_number BETWEEN 1 AND 12),
      olympiad TEXT NOT NULL DEFAULT 'OlympIQ',
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL DEFAULT '',
      test_name TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 5 CHECK (duration_minutes > 0),
      total_questions INTEGER NOT NULL DEFAULT 0,
      total_marks REAL NOT NULL DEFAULT 0,
      access_type TEXT NOT NULL DEFAULT 'free' CHECK (access_type IN ('free', 'premium')),
      published_status INTEGER NOT NULL DEFAULT 1 CHECK (published_status IN (0, 1)),
      premium_requirement TEXT NOT NULL DEFAULT 'None',
      updated_at TEXT NOT NULL
    );
    INSERT OR IGNORE INTO test_access_v2
      (test_id, class_number, olympiad, subject, chapter, test_name, duration_minutes, total_questions, total_marks, access_type, published_status, premium_requirement, updated_at)
    SELECT test_id, class_number, olympiad, subject, chapter, test_name, duration_minutes, total_questions, total_marks, access_type, published_status, premium_requirement, updated_at
    FROM test_access;
    DROP TABLE test_access;
    ALTER TABLE test_access_v2 RENAME TO test_access;
    CREATE INDEX IF NOT EXISTS idx_test_access_class ON test_access(class_number, published_status, access_type);
    CREATE INDEX IF NOT EXISTS idx_test_access_lookup ON test_access(class_number, subject);
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admin_roles (
      role_id TEXT PRIMARY KEY,
      role_name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      permissions_json TEXT NOT NULL,
      is_system INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_accounts (
      admin_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role_id TEXT NOT NULL REFERENCES admin_roles(role_id) ON DELETE RESTRICT,
      active_status INTEGER NOT NULL DEFAULT 1 CHECK (active_status IN (0, 1)),
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS classes (
      class_number INTEGER PRIMARY KEY CHECK (class_number BETWEEN 1 AND 12),
      label TEXT NOT NULL,
      active_status INTEGER NOT NULL DEFAULT 1 CHECK (active_status IN (0, 1)),
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS olympiad_categories (
      category_id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      applicable_classes_json TEXT NOT NULL,
      default_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (default_duration_minutes > 0),
      default_marks_per_question REAL NOT NULL DEFAULT 1 CHECK (default_marks_per_question > 0),
      default_negative_marks REAL NOT NULL DEFAULT 0 CHECK (default_negative_marks >= 0),
      active_status INTEGER NOT NULL DEFAULT 1 CHECK (active_status IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subjects (
      subject_id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      active_status INTEGER NOT NULL DEFAULT 1 CHECK (active_status IN (0, 1)),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS class_subject_assignments (
      assignment_id TEXT PRIMARY KEY,
      class_number INTEGER NOT NULL REFERENCES classes(class_number) ON DELETE CASCADE,
      olympiad_code TEXT NOT NULL DEFAULT '',
      subject_id TEXT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
      active_status INTEGER NOT NULL DEFAULT 1 CHECK (active_status IN (0, 1)),
      created_at TEXT NOT NULL,
      UNIQUE (class_number, olympiad_code, subject_id)
    );

    CREATE TABLE IF NOT EXISTS chapters (
      chapter_id TEXT PRIMARY KEY,
      class_number INTEGER NOT NULL REFERENCES classes(class_number) ON DELETE CASCADE,
      olympiad_code TEXT NOT NULL DEFAULT '',
      subject_id TEXT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
      chapter_name TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active_status INTEGER NOT NULL DEFAULT 1 CHECK (active_status IN (0, 1)),
      created_at TEXT NOT NULL,
      UNIQUE (class_number, olympiad_code, subject_id, chapter_name)
    );

    CREATE TABLE IF NOT EXISTS questions (
      question_id TEXT PRIMARY KEY,
      class_number INTEGER NOT NULL CHECK (class_number BETWEEN 1 AND 12) REFERENCES classes(class_number),
      olympiad TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL DEFAULT '',
      topic TEXT NOT NULL DEFAULT '',
      question_type TEXT NOT NULL DEFAULT 'single_mcq' CHECK (question_type IN ('single_mcq', 'multi_mcq', 'image_mcq', 'diagram_mcq')),
      question_text TEXT NOT NULL,
      option_a TEXT NOT NULL,
      option_b TEXT NOT NULL,
      option_c TEXT NOT NULL,
      option_d TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
      marks REAL NOT NULL DEFAULT 1 CHECK (marks > 0),
      negative_marks REAL NOT NULL DEFAULT 0 CHECK (negative_marks >= 0),
      image_url TEXT NOT NULL DEFAULT '',
      diagram_url TEXT NOT NULL DEFAULT '',
      source_author TEXT NOT NULL DEFAULT '',
      publication_status TEXT NOT NULL DEFAULT 'published' CHECK (publication_status IN ('draft', 'published', 'archived')),
      legacy_key TEXT UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mock_tests (
      test_id TEXT PRIMARY KEY,
      test_name TEXT NOT NULL,
      class_number INTEGER NOT NULL CHECK (class_number BETWEEN 1 AND 12) REFERENCES classes(class_number),
      olympiad TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL DEFAULT '',
      creation_mode TEXT NOT NULL DEFAULT 'manual' CHECK (creation_mode IN ('manual', 'automatic')),
      question_count INTEGER NOT NULL DEFAULT 0,
      duration_minutes INTEGER NOT NULL DEFAULT 5 CHECK (duration_minutes > 0),
      marks_per_question REAL,
      negative_marks REAL NOT NULL DEFAULT 0 CHECK (negative_marks >= 0),
      total_marks REAL NOT NULL DEFAULT 0,
      difficulty TEXT NOT NULL DEFAULT 'mixed' CHECK (difficulty IN ('mixed', 'easy', 'medium', 'hard')),
      access_type TEXT NOT NULL DEFAULT 'free' CHECK (access_type IN ('free', 'premium')),
      published_status TEXT NOT NULL DEFAULT 'published' CHECK (published_status IN ('draft', 'published')),
      instructions TEXT NOT NULL DEFAULT '',
      randomize_questions INTEGER NOT NULL DEFAULT 1 CHECK (randomize_questions IN (0, 1)),
      randomize_options INTEGER NOT NULL DEFAULT 0 CHECK (randomize_options IN (0, 1)),
      auto_submit INTEGER NOT NULL DEFAULT 1 CHECK (auto_submit IN (0, 1)),
      show_explanation_after_submit INTEGER NOT NULL DEFAULT 1 CHECK (show_explanation_after_submit IN (0, 1)),
      created_by TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS test_questions (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL REFERENCES mock_tests(test_id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES questions(question_id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      marks_override REAL,
      negative_marks_override REAL,
      UNIQUE (test_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS exam_attempts (
      attempt_id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(user_id) ON DELETE SET NULL,
      is_guest INTEGER NOT NULL DEFAULT 0,
      test_id TEXT,
      class_number INTEGER NOT NULL,
      olympiad TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      exam_name TEXT NOT NULL,
      started_at TEXT NOT NULL,
      submitted_at TEXT,
      status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted')),
      questions_snapshot_json TEXT NOT NULL,
      show_explanation_after_submit INTEGER NOT NULL DEFAULT 1,
      time_taken_seconds INTEGER
    );

    CREATE TABLE IF NOT EXISTS exam_answers (
      answer_id TEXT PRIMARY KEY,
      attempt_id TEXT NOT NULL REFERENCES exam_attempts(attempt_id) ON DELETE CASCADE,
      question_id TEXT NOT NULL,
      question_order INTEGER NOT NULL,
      selected_option TEXT NOT NULL DEFAULT '',
      correct_option TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      marks_awarded REAL NOT NULL DEFAULT 0,
      negative_applied REAL NOT NULL DEFAULT 0,
      UNIQUE (attempt_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS results (
      result_id TEXT PRIMARY KEY,
      attempt_id TEXT NOT NULL UNIQUE REFERENCES exam_attempts(attempt_id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(user_id) ON DELETE SET NULL,
      is_guest INTEGER NOT NULL DEFAULT 0,
      student_name TEXT NOT NULL,
      student_email TEXT NOT NULL DEFAULT '',
      test_id TEXT,
      class_number INTEGER NOT NULL,
      olympiad TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      exam_name TEXT NOT NULL,
      total_questions INTEGER NOT NULL DEFAULT 0,
      attempted_count INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      wrong_count INTEGER NOT NULL DEFAULT 0,
      unattempted_count INTEGER NOT NULL DEFAULT 0,
      marks_obtained REAL NOT NULL DEFAULT 0,
      total_marks REAL NOT NULL DEFAULT 0,
      negative_deducted REAL NOT NULL DEFAULT 0,
      percentage REAL NOT NULL DEFAULT 0,
      grade TEXT NOT NULL DEFAULT '',
      performance_label TEXT NOT NULL DEFAULT '',
      time_taken_seconds INTEGER,
      submitted_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_questions_lookup ON questions(class_number, subject, publication_status);
    CREATE INDEX IF NOT EXISTS idx_questions_olympiad ON questions(olympiad, class_number, difficulty);
    CREATE INDEX IF NOT EXISTS idx_questions_chapter ON questions(chapter);
    CREATE INDEX IF NOT EXISTS idx_mock_tests_lookup ON mock_tests(class_number, published_status, access_type);
    CREATE INDEX IF NOT EXISTS idx_test_questions_test ON test_questions(test_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_attempts_user ON exam_attempts(user_id, status, started_at);
    CREATE INDEX IF NOT EXISTS idx_results_user ON results(user_id, submitted_at);
    CREATE INDEX IF NOT EXISTS idx_results_filters ON results(class_number, subject, olympiad, submitted_at);
    `
  );

  // Seed default Admin Roles, Classes 1..12, and Olympiad Categories idempotently
  const seedNow = new Date().toISOString();
  const insRole = db.prepare(`
    INSERT OR IGNORE INTO admin_roles (role_id, role_name, description, permissions_json, is_system, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const r of DEFAULT_ROLES) {
    insRole.run(r.roleId, r.roleName, r.description, JSON.stringify(r.permissions), r.isSystem, seedNow);
  }

  const insClass = db.prepare(`
    INSERT OR IGNORE INTO classes (class_number, label, active_status, sort_order)
    VALUES (?, ?, 1, ?)
  `);
  for (let c = 1; c <= 12; c += 1) {
    insClass.run(c, `Class ${c}`, c);
  }

  const insOlympiad = db.prepare(`
    INSERT OR IGNORE INTO olympiad_categories
      (category_id, code, name, description, applicable_classes_json, default_duration_minutes, default_marks_per_question, default_negative_marks, active_status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  for (const o of DEFAULT_OLYMPIADS) {
    insOlympiad.run(
      o.categoryId,
      o.code,
      o.name,
      o.description,
      JSON.stringify(o.applicableClasses),
      o.defaultDurationMinutes,
      o.defaultMarksPerQuestion,
      o.defaultNegativeMarks,
      seedNow,
      seedNow
    );
  }

  runMigration(
    '004',
    'interactive_lessons_editor',
    `
    CREATE TABLE IF NOT EXISTS interactive_lessons (
      lesson_id TEXT PRIMARY KEY,
      class_number INTEGER NOT NULL CHECK (class_number BETWEEN 1 AND 12),
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL,
      duration_label TEXT NOT NULL DEFAULT '4 min',
      key_formula TEXT NOT NULL DEFAULT '',
      visual_type TEXT NOT NULL DEFAULT 'formula',
      scenes_json TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(class_number, subject, chapter)
    );
    CREATE INDEX IF NOT EXISTS idx_interactive_lessons_cls_subj
      ON interactive_lessons(class_number, subject, published);
    `
  );

  // Upgrade starter brand labels cleanly for existing databases
  try {
    db.exec(`
      UPDATE mock_tests SET olympiad = 'OlympIQ' WHERE olympiad = 'OlympiaBee';
      UPDATE test_access SET olympiad = 'OlympIQ' WHERE olympiad = 'OlympiaBee';
      UPDATE questions SET source_author = 'OlympIQ Starter Bank' WHERE source_author = 'OlympiaBee Starter Bank';
    `);
  } catch {}

  function getMeta(key) {
    const row = db.prepare('SELECT meta_value FROM system_meta WHERE meta_key = ?').get(key);
    return row ? row.meta_value : null;
  }

  function setMeta(key, value) {
    db.prepare(`
      INSERT INTO system_meta (meta_key, meta_value, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(meta_key) DO UPDATE SET meta_value = excluded.meta_value, updated_at = excluded.updated_at
    `).run(key, String(value), new Date().toISOString());
  }

  function formatQuestionRow(row) {
    if (!row) return null;
    return {
      questionId: row.question_id,
      id: row.question_id,
      classNumber: Number(row.class_number),
      olympiad: row.olympiad || '',
      subject: row.subject,
      chapter: row.chapter || '',
      topic: row.topic || '',
      questionType: row.question_type || 'single_mcq',
      questionText: row.question_text,
      question: row.question_text,
      options: {
        A: row.option_a,
        B: row.option_b,
        C: row.option_c,
        D: row.option_d
      },
      optionA: row.option_a,
      optionB: row.option_b,
      optionC: row.option_c,
      optionD: row.option_d,
      correctAnswer: row.correct_answer,
      answer: row.correct_answer,
      explanation: row.explanation || '',
      difficulty: row.difficulty || 'medium',
      marks: Number(row.marks || 1),
      negativeMarks: Number(row.negative_marks || 0),
      imageUrl: row.image_url || '',
      diagramUrl: row.diagram_url || '',
      sourceAuthor: row.source_author || '',
      publicationStatus: row.publication_status || 'published',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function formatOlympiadRow(row) {
    if (!row) return null;
    return {
      categoryId: row.category_id,
      code: row.code,
      name: row.name,
      description: row.description || '',
      applicableClasses: safeJsonParse(row.applicable_classes_json, []),
      defaultDurationMinutes: Number(row.default_duration_minutes || 30),
      defaultMarksPerQuestion: Number(row.default_marks_per_question || 1),
      defaultNegativeMarks: Number(row.default_negative_marks || 0),
      activeStatus: Boolean(row.active_status),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function formatMockTestRow(row) {
    if (!row) return null;
    return {
      testId: row.test_id,
      testName: row.test_name,
      classNumber: Number(row.class_number),
      olympiad: row.olympiad || '',
      subject: row.subject,
      chapter: row.chapter || '',
      creationMode: row.creation_mode || 'manual',
      questionCount: Number(row.question_count || 0),
      totalQuestions: Number(row.question_count || 0),
      durationMinutes: Number(row.duration_minutes || 5),
      marksPerQuestion: row.marks_per_question !== null && row.marks_per_question !== undefined ? Number(row.marks_per_question) : null,
      negativeMarks: Number(row.negative_marks || 0),
      totalMarks: Number(row.total_marks || 0),
      difficulty: row.difficulty || 'mixed',
      accessType: row.access_type || 'free',
      publishedStatus: row.published_status === 'published',
      statusText: row.published_status || 'published',
      instructions: row.instructions || '',
      randomizeQuestions: Boolean(row.randomize_questions),
      randomizeOptions: Boolean(row.randomize_options),
      autoSubmit: Boolean(row.auto_submit),
      showExplanationAfterSubmit: Boolean(row.show_explanation_after_submit),
      createdBy: row.created_by || 'admin',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function ensureSubjectAndChapter({ classNumber, subjectName, olympiadCode = '', chapterName = '' }) {
    const cleanSubject = String(subjectName || '').trim();
    if (!cleanSubject) return null;
    const now = new Date().toISOString();
    const subjectCode = slugify(cleanSubject) || slugify(crypto.randomUUID().slice(0, 6));
    let subRow = db.prepare('SELECT * FROM subjects WHERE LOWER(name) = LOWER(?)').get(cleanSubject);
    if (!subRow) {
      const subjectId = `sub-${subjectCode}-${crypto.randomUUID().slice(0, 4)}`;
      db.prepare('INSERT OR IGNORE INTO subjects (subject_id, name, code, active_status, created_at) VALUES (?, ?, ?, 1, ?)')
        .run(subjectId, cleanSubject, `${subjectCode}-${crypto.randomUUID().slice(0, 4)}`, now);
      subRow = db.prepare('SELECT * FROM subjects WHERE LOWER(name) = LOWER(?)').get(cleanSubject);
    }

    if (subRow && classNumber >= 1 && classNumber <= 12) {
      db.prepare(`
        INSERT OR IGNORE INTO class_subject_assignments (assignment_id, class_number, olympiad_code, subject_id, active_status, created_at)
        VALUES (?, ?, ?, ?, 1, ?)
      `).run(crypto.randomUUID(), classNumber, String(olympiadCode || '').trim().toUpperCase(), subRow.subject_id, now);

      const cleanChapter = String(chapterName || '').trim();
      if (cleanChapter) {
        db.prepare(`
          INSERT OR IGNORE INTO chapters (chapter_id, class_number, olympiad_code, subject_id, chapter_name, sort_order, active_status, created_at)
          VALUES (?, ?, ?, ?, ?, 0, 1, ?)
        `).run(crypto.randomUUID(), classNumber, String(olympiadCode || '').trim().toUpperCase(), subRow.subject_id, cleanChapter, now);
      }
    }
    return subRow;
  }

  function syncTestAccessForMockTest(test) {
    if (!test) return;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO test_access
        (test_id, class_number, olympiad, subject, chapter, test_name, duration_minutes, total_questions, total_marks, access_type, published_status, premium_requirement, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(test_id) DO UPDATE SET
        class_number = excluded.class_number,
        olympiad = excluded.olympiad,
        subject = excluded.subject,
        chapter = excluded.chapter,
        test_name = excluded.test_name,
        duration_minutes = excluded.duration_minutes,
        total_questions = excluded.total_questions,
        total_marks = excluded.total_marks,
        access_type = excluded.access_type,
        published_status = excluded.published_status,
        premium_requirement = excluded.premium_requirement,
        updated_at = excluded.updated_at
    `).run(
      test.testId,
      test.classNumber,
      test.olympiad || 'OlympIQ',
      test.subject,
      test.chapter || '',
      test.testName,
      test.durationMinutes,
      test.questionCount,
      test.totalMarks,
      test.accessType,
      test.publishedStatus ? 1 : 0,
      test.accessType === 'premium' ? 'Active Premium Subscription' : 'None',
      now
    );
  }

  // One-time bootstrap from legacy questions.xlsx so existing questions & default exams work out of the box
  function bootstrapFromLegacyQuestions(legacyQuestions = []) {
    if (getMeta('legacy_questions_bootstrapped') === '1') return;
    const existingCount = Number(db.prepare('SELECT COUNT(*) AS cnt FROM questions').get()?.cnt || 0);
    if (existingCount > 0) {
      setMeta('legacy_questions_bootstrapped', '1');
      return;
    }

    withTransaction(() => {
      const grouped = new Map();
      const now = new Date().toISOString();
      const existingTests = subscriptionStore.listTests({ includeUnpublished: true });
      const accessByClassSub = new Map(existingTests.map(t => [`${t.classNumber}::${t.subject.toLowerCase()}`, t]));

      for (const q of legacyQuestions) {
        const classNumber = parseClassValue(q.classNumber);
        if (classNumber === null || !q.subject || !q.question) continue;
        const legacyKey = `legacy-${q.id}`;
        const qId = `q-seed-${String(q.id).padStart(4, '0')}`;
        const olympiad = String(q.olympiad || '').trim();
        const subject = String(q.subject).trim();
        const chapter = String(q.chapter || '').trim();
        const explanation = String(q.explanation || '').trim();
        const marks = Number(q.marks || 1) > 0 ? Number(q.marks || 1) : 1;
        const answer = ['A', 'B', 'C', 'D'].includes(String(q.answer).toUpperCase()) ? String(q.answer).toUpperCase() : 'A';

        db.prepare(`
          INSERT OR IGNORE INTO questions
            (question_id, class_number, olympiad, subject, chapter, topic, question_type, question_text,
             option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, marks, negative_marks,
             image_url, diagram_url, source_author, publication_status, legacy_key, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, '', 'single_mcq', ?, ?, ?, ?, ?, ?, ?, 'medium', ?, 0, '', '', 'OlympIQ Starter Bank', 'published', ?, ?, ?)
        `).run(
          qId,
          classNumber,
          olympiad,
          subject,
          chapter,
          String(q.question).trim(),
          String(q.options?.A ?? ''),
          String(q.options?.B ?? ''),
          String(q.options?.C ?? ''),
          String(q.options?.D ?? ''),
          answer,
          explanation,
          marks,
          legacyKey,
          now,
          now
        );

        ensureSubjectAndChapter({ classNumber, subjectName: subject, olympiadCode: olympiad, chapterName: chapter });

        const key = `${classNumber}::${subject.toLowerCase()}`;
        if (!grouped.has(key)) {
          grouped.set(key, {
            classNumber,
            subject,
            olympiad: olympiad || 'OlympIQ',
            chapters: new Set(),
            durationMinutes: Number(q.durationMinutes || 5) || 5,
            questionIds: [],
            totalMarks: 0
          });
        }
        const g = grouped.get(key);
        if (chapter) g.chapters.add(chapter);
        g.questionIds.push({ questionId: qId, marks });
        g.totalMarks += marks;
      }

      for (const [key, g] of grouped.entries()) {
        const legacyAccess = accessByClassSub.get(key);
        const testId = legacyAccess?.testId || `test-c${g.classNumber}-${slugify(g.subject) || 'exam'}`;
        const testName = legacyAccess?.testName || `Class ${g.classNumber} ${g.subject} Exam`;
        const accessType = legacyAccess?.accessType || 'free';
        const published = legacyAccess ? (legacyAccess.publishedStatus ? 'published' : 'draft') : 'published';
        const durationMinutes = legacyAccess?.durationMinutes || g.durationMinutes || 5;

        db.prepare(`
          INSERT OR IGNORE INTO mock_tests
            (test_id, test_name, class_number, olympiad, subject, chapter, creation_mode, question_count, duration_minutes,
             marks_per_question, negative_marks, total_marks, difficulty, access_type, published_status, instructions,
             randomize_questions, randomize_options, auto_submit, show_explanation_after_submit, created_by, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, ?, NULL, 0, ?, 'mixed', ?, ?, ?, 1, 0, 1, 1, 'system-seed', ?, ?)
        `).run(
          testId,
          testName,
          g.classNumber,
          legacyAccess?.olympiad || g.olympiad,
          g.subject,
          Array.from(g.chapters).join(', '),
          g.questionIds.length,
          durationMinutes,
          g.totalMarks,
          accessType,
          published,
          'Read each question carefully. The timer starts once you enter the exam and submits automatically on expiry.',
          now,
          now
        );

        g.questionIds.forEach((item, idx) => {
          db.prepare(`
            INSERT OR IGNORE INTO test_questions (id, test_id, question_id, sort_order)
            VALUES (?, ?, ?, ?)
          `).run(crypto.randomUUID(), testId, item.questionId, idx + 1);
        });
      }

      setMeta('legacy_questions_bootstrapped', '1');
    });
  }

  function bootstrapFromWorkbookRows({ filename, rows = [], contentHash = '', force = false }) {
    const cleanFile = String(filename || '').trim();
    if (!cleanFile || !Array.isArray(rows) || !rows.length) return { filename: cleanFile, skipped: true, importedQuestions: 0, createdTests: 0 };
    const metaKey = `imported_xlsx::${cleanFile}`;
    const hashKey = `imported_xlsx_hash::${cleanFile}`;
    const prevHash = contentHash ? getMeta(hashKey) : null;
    if (!force && getMeta(metaKey) !== null && (!contentHash || prevHash === contentHash)) {
      return { filename: cleanFile, alreadyImported: true, importedQuestions: 0, createdTests: 0 };
    }

    const existingSigs = new Set(
      db.prepare("SELECT class_number, subject, question_text FROM questions WHERE publication_status != 'archived'")
        .all()
        .map(r => questionSignature(r.class_number, r.subject, r.question_text))
    );
    const existingIds = new Set(
      db.prepare('SELECT question_id FROM questions').all().map(r => r.question_id)
    );

    const now = new Date().toISOString();
    const isAdvanced = /advanced|hots/i.test(cleanFile);
    const trackLabel = isAdvanced ? 'Advanced & HOTS' : 'Core Practice';
    const fileHash = crypto.createHash('sha1').update(cleanFile.toLowerCase()).digest('hex').slice(0, 6);
    const fileSlug = `${slugify(cleanFile.replace(/\.xlsx?$/i, '')).slice(0, 20) || 'bank'}-${fileHash}`;

    let importedQuestions = 0;
    let createdTests = 0;

    withTransaction(() => {
      const grouped = new Map();
      const insQ = db.prepare(`
        INSERT INTO questions
          (question_id, class_number, olympiad, subject, chapter, topic, question_type, question_text,
           option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, marks, negative_marks,
           image_url, diagram_url, source_author, publication_status, legacy_key, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      rows.forEach((raw, idx) => {
        const { errors, normalized } = validateQuestionInput(raw, { requirePublishReady: true });
        if (errors.length) return;
        const sig = questionSignature(normalized.classNumber, normalized.subject, normalized.questionText);
        if (existingSigs.has(sig)) return;
        existingSigs.add(sig);

        let qId = String(raw.question_id ?? raw.questionId ?? '').trim();
        if (!qId || existingIds.has(qId)) {
          qId = `q-${fileSlug}-${String(idx + 1).padStart(4, '0')}`;
          if (existingIds.has(qId)) qId = `q-${crypto.randomUUID().slice(0, 10)}`;
        }
        existingIds.add(qId);

        insQ.run(
          qId,
          normalized.classNumber,
          normalized.olympiad,
          normalized.subject,
          normalized.chapter,
          normalized.topic,
          normalized.questionType,
          normalized.questionText,
          normalized.optionA,
          normalized.optionB,
          normalized.optionC,
          normalized.optionD,
          normalized.correctAnswer,
          normalized.explanation,
          normalized.difficulty,
          normalized.marks,
          normalized.negativeMarks,
          normalized.imageUrl,
          normalized.diagramUrl,
          normalized.sourceAuthor || cleanFile,
          normalized.publicationStatus,
          `${cleanFile}::${idx + 1}`,
          now,
          now
        );

        ensureSubjectAndChapter({
          classNumber: normalized.classNumber,
          subjectName: normalized.subject,
          olympiadCode: normalized.olympiad,
          chapterName: normalized.chapter
        });

        importedQuestions += 1;

        const key = `${normalized.classNumber}::${normalized.olympiad.toLowerCase()}::${normalized.subject.toLowerCase()}`;
        if (!grouped.has(key)) {
          grouped.set(key, {
            classNumber: normalized.classNumber,
            olympiad: normalized.olympiad,
            subject: normalized.subject,
            items: []
          });
        }
        grouped.get(key).items.push({ questionId: qId, marks: normalized.marks, negativeMarks: normalized.negativeMarks });
      });

      const insTest = db.prepare(`
        INSERT OR IGNORE INTO mock_tests
          (test_id, test_name, class_number, olympiad, subject, chapter, creation_mode, question_count, duration_minutes,
           marks_per_question, negative_marks, total_marks, difficulty, access_type, published_status, instructions,
           randomize_questions, randomize_options, auto_submit, show_explanation_after_submit, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, '', 'manual', ?, ?, NULL, ?, ?, ?, 'free', 'published', ?, 1, 0, 1, 1, 'excel-auto-sync', ?, ?)
      `);
      const insTQ = db.prepare(`
        INSERT OR IGNORE INTO test_questions (id, test_id, question_id, sort_order)
        VALUES (?, ?, ?, ?)
      `);

      const isCoreQuestionsWorkbook = cleanFile.toLowerCase() === 'questions.xlsx';
      for (const g of grouped.values()) {
        if (isCoreQuestionsWorkbook) {
          syncQuestionBankPracticeSet({ classNumber: g.classNumber, subject: g.subject });
          continue;
        }
        const CHUNK_SIZE = 25;
        const chunks = [];
        for (let i = 0; i < g.items.length; i += CHUNK_SIZE) {
          chunks.push(g.items.slice(i, i + CHUNK_SIZE));
        }

        let appendedExisting = false;
        chunks.forEach((chunk, cIdx) => {
          const setNum = cIdx + 1;
          const prefix = g.olympiad ? `${g.olympiad} ` : '';
          const setLabel = chunks.length > 1 ? ` — ${trackLabel} Set ${setNum}` : '';
          const testName = `Class ${g.classNumber} ${prefix}${g.subject}${setLabel}`;
          const testId = `test-${fileSlug}-c${g.classNumber}-s${setNum}`.slice(0, 64);
          const totalMarks = Number(chunk.reduce((s, item) => s + Number(item.marks || 1), 0).toFixed(2));
          const maxNeg = Math.max(0, ...chunk.map(item => Number(item.negativeMarks || 0)));
          const durationMinutes = chunk.length >= 20 ? 30 : Math.max(5, chunk.length * 2);

          const res = insTest.run(
            testId,
            testName,
            g.classNumber,
            g.olympiad,
            g.subject,
            chunk.length,
            durationMinutes,
            maxNeg,
            totalMarks,
            isAdvanced ? 'hard' : 'mixed',
            `Attempt ${chunk.length} Olympiad practice questions from ${cleanFile}. Timer auto-submits when time ends.`,
            now,
            now
          );

          if (res.changes > 0) {
            createdTests += 1;
            chunk.forEach((item, qIdx) => {
              insTQ.run(crypto.randomUUID(), testId, item.questionId, qIdx + 1);
            });
            const saved = getMockTestById(testId);
            syncTestAccessForMockTest(saved);
          } else {
            appendedExisting = true;
          }
        });
        if (appendedExisting) {
          syncQuestionBankPracticeSet({ classNumber: g.classNumber, subject: g.subject });
        }
      }

      setMeta(metaKey, String(importedQuestions));
      if (contentHash) setMeta(hashKey, contentHash);
      if (importedQuestions > 0) {
        logAudit({
          actorType: 'system',
          actorId: 'excel-sync',
          action: 'WORKBOOK_SYNC_IMPORTED',
          details: { filename: cleanFile, importedQuestions, createdTests }
        });
      }
    });

    return { filename: cleanFile, alreadyImported: false, importedQuestions, createdTests };
  }

  function bootstrapLegacyResults(legacyResults = [], attemptReviewMap = {}) {
    if (getMeta('legacy_results_bootstrapped') === '1') return;
    withTransaction(() => {
      legacyResults.forEach((row, idx) => {
        const attemptId = String(row.AttemptId || `legacy-res-${idx}-${crypto.createHash('sha1').update(JSON.stringify(row)).digest('hex').slice(0, 8)}`);
        const existing = db.prepare('SELECT 1 FROM results WHERE attempt_id = ?').get(attemptId);
        if (existing) return;

        const studentId = String(row.StudentId || '').trim();
        const userExists = studentId ? Boolean(db.prepare('SELECT 1 FROM users WHERE user_id = ?').get(studentId)) : false;
        const classNumber = parseClassValue(row.Class) || 1;
        const subject = String(row.Subject || 'General').trim();
        const submittedAt = row.SubmittedAt ? String(row.SubmittedAt) : new Date().toISOString();
        const snap = studentId && attemptReviewMap?.[studentId]?.[attemptId];
        const snapQuestions = Array.isArray(snap?.review) ? snap.review : [];

        db.prepare(`
          INSERT OR IGNORE INTO exam_attempts
            (attempt_id, user_id, is_guest, test_id, class_number, olympiad, subject, exam_name, started_at, submitted_at, status, questions_snapshot_json, show_explanation_after_submit, time_taken_seconds)
          VALUES (?, ?, ?, '', ?, '', ?, ?, ?, ?, 'submitted', ?, 1, ?)
        `).run(
          attemptId,
          userExists ? studentId : null,
          userExists ? 0 : 1,
          classNumber,
          subject,
          String(row.ExamName || `${subject} Exam`),
          submittedAt,
          submittedAt,
          JSON.stringify(snapQuestions),
          row.TimeTakenSeconds !== '' && row.TimeTakenSeconds !== undefined ? Number(row.TimeTakenSeconds) : null
        );

        const totalQ = Number(row.Questions || 0);
        const att = Number(row.Attempted || 0);
        const cor = Number(row.Correct || 0);
        const wrg = row.Wrong !== '' && row.Wrong !== undefined ? Number(row.Wrong) : Math.max(0, att - cor);
        const unatt = row.Unattempted !== '' && row.Unattempted !== undefined ? Number(row.Unattempted) : Math.max(0, totalQ - att);
        const marksObt = Number(row.MarksObtained ?? row.Points ?? 0);
        const totalMarks = Number(row.TotalMarks ?? row.TotalPoints ?? 0);
        const pct = row.Percentage !== '' && row.Percentage !== undefined
          ? Number(row.Percentage)
          : (totalMarks ? Number((marksObt / totalMarks * 100).toFixed(2)) : 0);

        db.prepare(`
          INSERT OR IGNORE INTO results
            (result_id, attempt_id, user_id, is_guest, student_name, student_email, test_id, class_number, olympiad, subject, exam_name,
             total_questions, attempted_count, correct_count, wrong_count, unattempted_count, marks_obtained, total_marks,
             negative_deducted, percentage, grade, performance_label, time_taken_seconds, submitted_at)
          VALUES (?, ?, ?, ?, ?, ?, '', ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
        `).run(
          crypto.randomUUID(),
          attemptId,
          userExists ? studentId : null,
          userExists ? 0 : 1,
          String(row.StudentName || 'Student'),
          String(row.StudentEmail || ''),
          classNumber,
          subject,
          String(row.ExamName || `${subject} Exam`),
          totalQ,
          att,
          cor,
          wrg,
          unatt,
          marksObt,
          totalMarks,
          pct,
          String(row.Grade || ''),
          String(row.PerformanceLabel || ''),
          row.TimeTakenSeconds !== '' && row.TimeTakenSeconds !== undefined ? Number(row.TimeTakenSeconds) : null,
          submittedAt
        );
      });
      setMeta('legacy_results_bootstrapped', '1');
    });
  }

  // ---- Admin Roles & Auth ----
  function listAdminRoles() {
    return db.prepare('SELECT * FROM admin_roles ORDER BY is_system DESC, role_name ASC').all().map(r => ({
      roleId: r.role_id,
      roleName: r.role_name,
      description: r.description,
      permissions: safeJsonParse(r.permissions_json, []),
      isSystem: Boolean(r.is_system),
      createdAt: r.created_at
    }));
  }

  function listAdminAccounts() {
    return db.prepare(`
      SELECT a.admin_id, a.name, a.email, a.role_id, a.active_status, a.created_at, a.last_login_at,
             r.role_name, r.permissions_json
      FROM admin_accounts a
      JOIN admin_roles r ON r.role_id = a.role_id
      ORDER BY a.created_at DESC
    `).all().map(row => ({
      adminId: row.admin_id,
      name: row.name,
      email: row.email,
      roleId: row.role_id,
      roleName: row.role_name,
      permissions: safeJsonParse(row.permissions_json, []),
      activeStatus: Boolean(row.active_status),
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at || ''
    }));
  }

  function createAdminAccount({ name, email, password, roleId, actorId = 'admin' }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanName || !cleanEmail || !password || String(password).length < 8) {
      throw new Error('Admin name, valid email, and password (at least 8 characters) are required.');
    }
    const role = db.prepare('SELECT * FROM admin_roles WHERE role_id = ? OR role_name = ?').get(String(roleId || ''), String(roleId || ''));
    if (!role) throw new Error('Invalid admin role selected.');
    const existing = db.prepare('SELECT 1 FROM admin_accounts WHERE email = ?').get(cleanEmail);
    if (existing) throw new Error('An admin account with this email already exists.');

    const adminId = `adm-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    withTransaction(() => {
      db.prepare(`
        INSERT INTO admin_accounts (admin_id, name, email, password_hash, role_id, active_status, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?)
      `).run(adminId, cleanName, cleanEmail, hashAdminPassword(String(password)), role.role_id, now);
      logAudit({
        actorType: 'admin',
        actorId,
        action: 'ADMIN_ACCOUNT_CREATED',
        details: { adminId, email: cleanEmail, roleName: role.role_name }
      });
    });
    return listAdminAccounts().find(a => a.adminId === adminId);
  }

  function updateAdminAccountStatus(adminId, { activeStatus, roleId }, actorId = 'admin') {
    const existing = db.prepare('SELECT * FROM admin_accounts WHERE admin_id = ?').get(String(adminId || ''));
    if (!existing) throw new Error('Admin account not found.');
    let nextRoleId = existing.role_id;
    if (roleId) {
      const role = db.prepare('SELECT role_id FROM admin_roles WHERE role_id = ?').get(roleId);
      if (!role) throw new Error('Role not found.');
      nextRoleId = role.role_id;
    }
    const nextActive = activeStatus !== undefined ? (activeStatus ? 1 : 0) : existing.active_status;
    withTransaction(() => {
      db.prepare('UPDATE admin_accounts SET active_status = ?, role_id = ? WHERE admin_id = ?')
        .run(nextActive, nextRoleId, existing.admin_id);
      logAudit({
        actorType: 'admin',
        actorId,
        action: 'ADMIN_ACCOUNT_UPDATED',
        details: { adminId: existing.admin_id, activeStatus: Boolean(nextActive), roleId: nextRoleId }
      });
    });
    return listAdminAccounts().find(a => a.adminId === existing.admin_id);
  }

  function authenticateAdminAccount(email, password) {
    const row = db.prepare(`
      SELECT a.*, r.role_name, r.permissions_json
      FROM admin_accounts a
      JOIN admin_roles r ON r.role_id = a.role_id
      WHERE LOWER(a.email) = LOWER(?)
    `).get(String(email || '').trim());
    if (!row || !row.active_status || !verifyAdminPassword(String(password || ''), row.password_hash)) {
      return null;
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE admin_accounts SET last_login_at = ? WHERE admin_id = ?').run(now, row.admin_id);
    logAudit({
      actorType: 'admin',
      actorId: row.admin_id,
      action: 'ADMIN_LOGIN',
      details: { email: row.email, role: row.role_name }
    });
    return {
      adminId: row.admin_id,
      name: row.name,
      email: row.email,
      roleId: row.role_id,
      roleName: row.role_name,
      permissions: safeJsonParse(row.permissions_json, [])
    };
  }

  // ---- Admin Dashboard Analytics ----
  function getAdminDashboardMetrics(nowMs = Date.now()) {
    syncExpiredSubscriptions(null, nowMs);
    const totalRegisteredStudents = Number(db.prepare('SELECT COUNT(*) AS cnt FROM users').get()?.cnt || 0);
    const totalActiveSubscribers = Number(
      db.prepare(`
        SELECT COUNT(DISTINCT s.user_id) AS cnt
        FROM user_subscriptions s
        JOIN subscription_plans p ON p.plan_id = s.plan_id
        WHERE s.status = 'active' AND p.is_free = 0
      `).get()?.cnt || 0
    );
    const totalFreeUsers = Math.max(0, totalRegisteredStudents - totalActiveSubscribers);
    const totalMockTests = Number(db.prepare('SELECT COUNT(*) AS cnt FROM mock_tests').get()?.cnt || 0);
    const publishedMockTests = Number(db.prepare("SELECT COUNT(*) AS cnt FROM mock_tests WHERE published_status = 'published'").get()?.cnt || 0);
    const premiumMockTests = Number(db.prepare("SELECT COUNT(*) AS cnt FROM mock_tests WHERE access_type = 'premium'").get()?.cnt || 0);
    const totalQuestions = Number(db.prepare("SELECT COUNT(*) AS cnt FROM questions WHERE publication_status != 'archived'").get()?.cnt || 0);
    const totalExamAttempts = Number(db.prepare('SELECT COUNT(*) AS cnt FROM results').get()?.cnt || 0);

    const nowDate = new Date(nowMs);
    const todayPrefix = nowDate.toISOString().slice(0, 10);
    const monthPrefix = nowDate.toISOString().slice(0, 7);

    const todaysExamAttempts = Number(
      db.prepare('SELECT COUNT(*) AS cnt FROM results WHERE substr(submitted_at, 1, 10) = ?').get(todayPrefix)?.cnt || 0
    );
    const totalVerifiedPayments = Number(
      db.prepare("SELECT COUNT(*) AS cnt FROM payments WHERE payment_status = 'captured'").get()?.cnt || 0
    );
    const monthlyRevenue = Number(
      db.prepare("SELECT COALESCE(SUM(amount_inr), 0) AS total FROM payments WHERE payment_status = 'captured' AND substr(COALESCE(verified_at, created_at), 1, 7) = ?")
        .get(monthPrefix)?.total || 0
    );
    const totalRevenue = Number(
      db.prepare("SELECT COALESCE(SUM(amount_inr), 0) AS total FROM payments WHERE payment_status = 'captured'")
        .get()?.total || 0
    );

    const recentRegistrations = db.prepare(`
      SELECT user_id, name, email, mobile_number, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 8
    `).all().map(u => ({
      userId: u.user_id,
      name: u.name,
      email: u.email,
      mobile: u.mobile_number || '',
      createdAt: u.created_at,
      isPremium: getUserSubscriptionSummary(u.user_id, nowMs).isPremium
    }));

    const recentSubmissions = db.prepare(`
      SELECT r.*
      FROM results r
      ORDER BY r.submitted_at DESC
      LIMIT 10
    `).all().map(r => ({
      resultId: r.result_id,
      attemptId: r.attempt_id,
      studentName: r.student_name,
      studentEmail: r.student_email,
      isGuest: Boolean(r.is_guest),
      classNumber: Number(r.class_number),
      olympiad: r.olympiad || '',
      subject: r.subject,
      examName: r.exam_name,
      marksObtained: Number(r.marks_obtained),
      totalMarks: Number(r.total_marks),
      percentage: Number(r.percentage),
      submittedAt: r.submitted_at
    }));

    const questionsBySubject = db.prepare(`
      SELECT subject, COUNT(*) AS count
      FROM questions
      WHERE publication_status != 'archived'
      GROUP BY subject
      ORDER BY count DESC
      LIMIT 10
    `).all();

    const attemptsByClass = db.prepare(`
      SELECT class_number AS classNumber, COUNT(*) AS attempts, ROUND(AVG(percentage), 1) AS avgPercentage
      FROM results
      GROUP BY class_number
      ORDER BY class_number ASC
    `).all();

    return {
      kpis: {
        totalRegisteredStudents,
        totalActiveSubscribers,
        totalFreeUsers,
        totalMockTests,
        publishedMockTests,
        premiumMockTests,
        totalQuestions,
        totalExamAttempts,
        todaysExamAttempts,
        totalVerifiedPayments,
        monthlyRevenue,
        totalRevenue
      },
      recentRegistrations,
      recentSubmissions,
      charts: {
        questionsBySubject,
        attemptsByClass
      }
    };
  }

  // ---- Class, Olympiad, Subject & Chapter Management ----
  function getCatalogOverview() {
    const classes = db.prepare('SELECT * FROM classes ORDER BY sort_order ASC').all().map(c => ({
      classNumber: Number(c.class_number),
      label: c.label,
      activeStatus: Boolean(c.active_status)
    }));
    const olympiads = db.prepare('SELECT * FROM olympiad_categories ORDER BY code ASC').all().map(formatOlympiadRow);
    const subjects = db.prepare('SELECT * FROM subjects ORDER BY name ASC').all().map(s => ({
      subjectId: s.subject_id,
      name: s.name,
      code: s.code,
      activeStatus: Boolean(s.active_status)
    }));
    const assignments = db.prepare(`
      SELECT a.*, s.name AS subject_name
      FROM class_subject_assignments a
      JOIN subjects s ON s.subject_id = a.subject_id
      ORDER BY a.class_number ASC, s.name ASC
    `).all().map(a => ({
      assignmentId: a.assignment_id,
      classNumber: Number(a.class_number),
      olympiadCode: a.olympiad_code || '',
      subjectId: a.subject_id,
      subjectName: a.subject_name,
      activeStatus: Boolean(a.active_status)
    }));
    const chapters = db.prepare(`
      SELECT ch.*, s.name AS subject_name
      FROM chapters ch
      JOIN subjects s ON s.subject_id = ch.subject_id
      ORDER BY ch.class_number ASC, s.name ASC, ch.sort_order ASC, ch.chapter_name ASC
    `).all().map(ch => ({
      chapterId: ch.chapter_id,
      classNumber: Number(ch.class_number),
      olympiadCode: ch.olympiad_code || '',
      subjectId: ch.subject_id,
      subjectName: ch.subject_name,
      chapterName: ch.chapter_name,
      activeStatus: Boolean(ch.active_status)
    }));
    return { classes, olympiads, subjects, assignments, chapters };
  }

  function updateClassStatus(classNumber, activeStatus, actorId = 'admin') {
    const cls = parseClassValue(classNumber);
    if (cls === null) throw new Error('Class must be between 1 and 12.');
    db.prepare('UPDATE classes SET active_status = ? WHERE class_number = ?').run(activeStatus ? 1 : 0, cls);
    logAudit({ actorType: 'admin', actorId, action: 'CLASS_UPDATED', details: { classNumber: cls, activeStatus: Boolean(activeStatus) } });
    return getCatalogOverview().classes.find(c => c.classNumber === cls);
  }

  function saveOlympiadCategory(input, { categoryId = null, actorId = 'admin' } = {}) {
    const existing = categoryId ? db.prepare('SELECT * FROM olympiad_categories WHERE category_id = ?').get(categoryId) : null;
    if (categoryId && !existing) throw new Error('Olympiad category not found.');

    const code = input?.code !== undefined
      ? String(input.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
      : (existing ? existing.code : '');
    const name = input?.name !== undefined ? String(input.name || '').trim() : (existing ? existing.name : '');
    if (!code || !name) throw new Error('Olympiad code and name are required.');

    const description = input?.description !== undefined ? String(input.description || '').trim() : (existing?.description || '');
    const applicableClasses = input?.applicableClasses !== undefined
      ? [...new Set((Array.isArray(input.applicableClasses) ? input.applicableClasses : []).map(parseClassValue).filter(Boolean))].sort((a, b) => a - b)
      : (existing ? safeJsonParse(existing.applicable_classes_json, []) : []);
    if (!applicableClasses.length) throw new Error('Select at least one applicable class (1–12).');

    const defaultDurationMinutes = input?.defaultDurationMinutes !== undefined
      ? Math.max(1, Math.round(Number(input.defaultDurationMinutes)))
      : (existing ? Number(existing.default_duration_minutes) : 30);
    const defaultMarksPerQuestion = input?.defaultMarksPerQuestion !== undefined
      ? Math.max(0.25, Number(input.defaultMarksPerQuestion))
      : (existing ? Number(existing.default_marks_per_question) : 1);
    const defaultNegativeMarks = input?.defaultNegativeMarks !== undefined
      ? Math.max(0, Number(input.defaultNegativeMarks))
      : (existing ? Number(existing.default_negative_marks) : 0);
    const activeStatus = input?.activeStatus !== undefined ? (input.activeStatus ? 1 : 0) : (existing ? Number(existing.active_status) : 1);
    const now = new Date().toISOString();

    return withTransaction(() => {
      if (categoryId) {
        db.prepare(`
          UPDATE olympiad_categories
          SET code = ?, name = ?, description = ?, applicable_classes_json = ?,
              default_duration_minutes = ?, default_marks_per_question = ?, default_negative_marks = ?,
              active_status = ?, updated_at = ?
          WHERE category_id = ?
        `).run(
          code, name, description, JSON.stringify(applicableClasses),
          defaultDurationMinutes, defaultMarksPerQuestion, defaultNegativeMarks, activeStatus, now, categoryId
        );
        logAudit({ actorType: 'admin', actorId, action: 'OLYMPIAD_UPDATED', details: { categoryId, code, activeStatus: Boolean(activeStatus), applicableClasses } });
        return formatOlympiadRow(db.prepare('SELECT * FROM olympiad_categories WHERE category_id = ?').get(categoryId));
      }

      if (db.prepare('SELECT 1 FROM olympiad_categories WHERE UPPER(code) = UPPER(?)').get(code)) {
        throw new Error(`Olympiad code "${code}" already exists.`);
      }
      const newId = `olympiad-${slugify(code)}-${crypto.randomUUID().slice(0, 4)}`;
      db.prepare(`
        INSERT INTO olympiad_categories
          (category_id, code, name, description, applicable_classes_json, default_duration_minutes, default_marks_per_question, default_negative_marks, active_status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newId, code, name, description, JSON.stringify(applicableClasses),
        defaultDurationMinutes, defaultMarksPerQuestion, defaultNegativeMarks, activeStatus, now, now
      );
      logAudit({ actorType: 'admin', actorId, action: 'OLYMPIAD_CREATED', details: { categoryId: newId, code, name, applicableClasses } });
      return formatOlympiadRow(db.prepare('SELECT * FROM olympiad_categories WHERE category_id = ?').get(newId));
    });
  }

  function assignSubjectToClass({ classNumber, olympiadCode = '', subjectName }, actorId = 'admin') {
    const cls = parseClassValue(classNumber);
    const cleanSubject = String(subjectName || '').trim();
    if (cls === null || !cleanSubject) throw new Error('Valid class (1–12) and subject name are required.');
    const row = ensureSubjectAndChapter({ classNumber: cls, subjectName: cleanSubject, olympiadCode });
    logAudit({ actorType: 'admin', actorId, action: 'SUBJECT_ASSIGNED', details: { classNumber: cls, olympiadCode, subjectName: row.name } });
    return getCatalogOverview();
  }

  function addChapterToClassSubject({ classNumber, olympiadCode = '', subjectName, chapterName }, actorId = 'admin') {
    const cls = parseClassValue(classNumber);
    const cleanSubject = String(subjectName || '').trim();
    const cleanChapter = String(chapterName || '').trim();
    if (cls === null || !cleanSubject || !cleanChapter) throw new Error('Class, subject, and chapter name are required.');
    ensureSubjectAndChapter({ classNumber: cls, subjectName: cleanSubject, olympiadCode, chapterName: cleanChapter });
    logAudit({ actorType: 'admin', actorId, action: 'CHAPTER_CREATED', details: { classNumber: cls, olympiadCode, subjectName: cleanSubject, chapterName: cleanChapter } });
    return getCatalogOverview();
  }

  function deleteChapter(chapterId, actorId = 'admin') {
    const ch = db.prepare('SELECT * FROM chapters WHERE chapter_id = ?').get(String(chapterId || ''));
    if (!ch) throw new Error('Chapter not found.');
    db.prepare('DELETE FROM chapters WHERE chapter_id = ?').run(ch.chapter_id);
    logAudit({ actorType: 'admin', actorId, action: 'CHAPTER_DELETED', details: { chapterId: ch.chapter_id, chapterName: ch.chapter_name } });
    return getCatalogOverview();
  }

  // ---- Question Bank Management ----
  function listQuestions({ classNumber, olympiad, subject, chapter, difficulty, questionType, publicationStatus, query, limit = 500, offset = 0 } = {}) {
    const conditions = [];
    const params = [];
    if (classNumber) {
      const cls = parseClassValue(classNumber);
      if (cls !== null) {
        conditions.push('class_number = ?');
        params.push(cls);
      }
    }
    if (olympiad) {
      conditions.push('LOWER(olympiad) = LOWER(?)');
      params.push(String(olympiad).trim());
    }
    if (subject) {
      conditions.push('LOWER(subject) = LOWER(?)');
      params.push(String(subject).trim());
    }
    if (chapter) {
      conditions.push('LOWER(chapter) = LOWER(?)');
      params.push(String(chapter).trim());
    }
    if (difficulty) {
      conditions.push('LOWER(difficulty) = LOWER(?)');
      params.push(String(difficulty).trim());
    }
    if (questionType) {
      conditions.push('LOWER(question_type) = LOWER(?)');
      params.push(normalizeQuestionType(questionType));
    }
    if (publicationStatus) {
      conditions.push('LOWER(publication_status) = LOWER(?)');
      params.push(String(publicationStatus).trim());
    } else {
      conditions.push("publication_status != 'archived'");
    }
    if (query) {
      const like = `%${String(query).trim().toLowerCase()}%`;
      conditions.push('(LOWER(question_id) LIKE ? OR LOWER(question_text) LIKE ? OR LOWER(chapter) LIKE ? OR LOWER(topic) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(source_author) LIKE ?)');
      params.push(like, like, like, like, like, like);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = Number(db.prepare(`SELECT COUNT(*) AS cnt FROM questions ${where}`).get(...params)?.cnt || 0);
    const safeLimit = Math.max(1, Math.min(2000, Number(limit) || 500));
    const safeOffset = Math.max(0, Number(offset) || 0);
    const rows = db.prepare(`
      SELECT * FROM questions ${where}
      ORDER BY updated_at DESC, class_number ASC, subject ASC
      LIMIT ? OFFSET ?
    `).all(...params, safeLimit, safeOffset);

    return {
      questions: rows.map(formatQuestionRow),
      total
    };
  }

  function getQuestionById(questionId) {
    return formatQuestionRow(db.prepare('SELECT * FROM questions WHERE question_id = ?').get(String(questionId || '').trim()));
  }

  function createQuestion(raw, actorId = 'admin') {
    const { errors, normalized } = validateQuestionInput(raw, { requirePublishReady: true });
    if (errors.length) throw new Error(errors.join(' '));
    const now = new Date().toISOString();
    const questionId = `q-${crypto.randomUUID().slice(0, 10)}`;

    withTransaction(() => {
      db.prepare(`
        INSERT INTO questions
          (question_id, class_number, olympiad, subject, chapter, topic, question_type, question_text,
           option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, marks, negative_marks,
           image_url, diagram_url, source_author, publication_status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        questionId,
        normalized.classNumber,
        normalized.olympiad,
        normalized.subject,
        normalized.chapter,
        normalized.topic,
        normalized.questionType,
        normalized.questionText,
        normalized.optionA,
        normalized.optionB,
        normalized.optionC,
        normalized.optionD,
        normalized.correctAnswer,
        normalized.explanation,
        normalized.difficulty,
        normalized.marks,
        normalized.negativeMarks,
        normalized.imageUrl,
        normalized.diagramUrl,
        normalized.sourceAuthor,
        normalized.publicationStatus,
        now,
        now
      );
      ensureSubjectAndChapter({
        classNumber: normalized.classNumber,
        subjectName: normalized.subject,
        olympiadCode: normalized.olympiad,
        chapterName: normalized.chapter
      });
      syncQuestionBankPracticeSet({ classNumber: normalized.classNumber, subject: normalized.subject });
      logAudit({
        actorType: 'admin',
        actorId,
        action: 'QUESTION_CREATED',
        details: { questionId, classNumber: normalized.classNumber, subject: normalized.subject, publicationStatus: normalized.publicationStatus }
      });
    });

    return getQuestionById(questionId);
  }

  function updateQuestion(questionId, raw, actorId = 'admin') {
    const existing = db.prepare('SELECT * FROM questions WHERE question_id = ?').get(String(questionId || '').trim());
    if (!existing) throw new Error('Question not found.');

    const merged = {
      classNumber: raw.classNumber ?? existing.class_number,
      olympiad: raw.olympiad !== undefined ? raw.olympiad : existing.olympiad,
      subject: raw.subject !== undefined ? raw.subject : existing.subject,
      chapter: raw.chapter !== undefined ? raw.chapter : existing.chapter,
      topic: raw.topic !== undefined ? raw.topic : existing.topic,
      questionType: raw.questionType !== undefined ? raw.questionType : existing.question_type,
      questionText: raw.questionText !== undefined ? raw.questionText : existing.question_text,
      optionA: raw.optionA !== undefined ? raw.optionA : existing.option_a,
      optionB: raw.optionB !== undefined ? raw.optionB : existing.option_b,
      optionC: raw.optionC !== undefined ? raw.optionC : existing.option_c,
      optionD: raw.optionD !== undefined ? raw.optionD : existing.option_d,
      correctAnswer: raw.correctAnswer !== undefined ? raw.correctAnswer : existing.correct_answer,
      explanation: raw.explanation !== undefined ? raw.explanation : existing.explanation,
      difficulty: raw.difficulty !== undefined ? raw.difficulty : existing.difficulty,
      marks: raw.marks !== undefined ? raw.marks : existing.marks,
      negativeMarks: raw.negativeMarks !== undefined ? raw.negativeMarks : existing.negative_marks,
      imageUrl: raw.imageUrl !== undefined ? raw.imageUrl : existing.image_url,
      diagramUrl: raw.diagramUrl !== undefined ? raw.diagramUrl : existing.diagram_url,
      sourceAuthor: raw.sourceAuthor !== undefined ? raw.sourceAuthor : existing.source_author,
      publicationStatus: raw.publicationStatus !== undefined ? raw.publicationStatus : existing.publication_status
    };

    const { errors, normalized } = validateQuestionInput(merged, { requirePublishReady: true });
    if (errors.length) throw new Error(errors.join(' '));
    const now = new Date().toISOString();

    withTransaction(() => {
      db.prepare(`
        UPDATE questions
        SET class_number = ?, olympiad = ?, subject = ?, chapter = ?, topic = ?, question_type = ?,
            question_text = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_answer = ?,
            explanation = ?, difficulty = ?, marks = ?, negative_marks = ?, image_url = ?, diagram_url = ?,
            source_author = ?, publication_status = ?, updated_at = ?
        WHERE question_id = ?
      `).run(
        normalized.classNumber,
        normalized.olympiad,
        normalized.subject,
        normalized.chapter,
        normalized.topic,
        normalized.questionType,
        normalized.questionText,
        normalized.optionA,
        normalized.optionB,
        normalized.optionC,
        normalized.optionD,
        normalized.correctAnswer,
        normalized.explanation,
        normalized.difficulty,
        normalized.marks,
        normalized.negativeMarks,
        normalized.imageUrl,
        normalized.diagramUrl,
        normalized.sourceAuthor,
        normalized.publicationStatus,
        now,
        existing.question_id
      );
      ensureSubjectAndChapter({
        classNumber: normalized.classNumber,
        subjectName: normalized.subject,
        olympiadCode: normalized.olympiad,
        chapterName: normalized.chapter
      });
      if (Number(existing.class_number) !== Number(normalized.classNumber) || String(existing.subject).toLowerCase() !== String(normalized.subject).toLowerCase()) {
        syncQuestionBankPracticeSet({ classNumber: existing.class_number, subject: existing.subject });
      }
      syncQuestionBankPracticeSet({ classNumber: normalized.classNumber, subject: normalized.subject });
      logAudit({
        actorType: 'admin',
        actorId,
        action: normalized.publicationStatus !== existing.publication_status && normalized.publicationStatus === 'published'
          ? 'QUESTION_PUBLISHED'
          : 'QUESTION_UPDATED',
        details: { questionId: existing.question_id, classNumber: normalized.classNumber, subject: normalized.subject, publicationStatus: normalized.publicationStatus }
      });
    });

    return getQuestionById(existing.question_id);
  }

  function duplicateQuestion(questionId, actorId = 'admin') {
    const existing = getQuestionById(questionId);
    if (!existing) throw new Error('Question not found.');
    const clone = createQuestion(
      {
        ...existing,
        questionText: `${existing.questionText} (Copy)`,
        publicationStatus: 'draft'
      },
      actorId
    );
    logAudit({ actorType: 'admin', actorId, action: 'QUESTION_DUPLICATED', details: { sourceId: questionId, newId: clone.questionId } });
    return clone;
  }

  function deleteQuestion(questionId, actorId = 'admin') {
    const existing = db.prepare('SELECT * FROM questions WHERE question_id = ?').get(String(questionId || '').trim());
    if (!existing) throw new Error('Question not found.');
    withTransaction(() => {
      db.prepare('DELETE FROM test_questions WHERE question_id = ?').run(existing.question_id);
      db.prepare('DELETE FROM questions WHERE question_id = ?').run(existing.question_id);
      syncQuestionBankPracticeSet({ classNumber: existing.class_number, subject: existing.subject });
      logAudit({
        actorType: 'admin',
        actorId,
        action: 'QUESTION_DELETED',
        details: { questionId: existing.question_id, subject: existing.subject, classNumber: existing.class_number }
      });
    });
    return { deleted: true, questionId: existing.question_id };
  }

  // ---- Bulk Excel & CSV Preview / Commit ----
  function previewBulkQuestions(rows = []) {
    if (!Array.isArray(rows)) throw new Error('Imported rows must be an array.');
    const existingRows = db.prepare("SELECT class_number, subject, question_text FROM questions WHERE publication_status != 'archived'").all();
    const existingSet = new Set(existingRows.map(r => questionSignature(r.class_number, r.subject, r.question_text)));
    const batchSeen = new Set();

    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;

    const evaluated = rows.map((raw, idx) => {
      const rowNumber = Number(raw.rowNumber || idx + 2);
      const { errors, normalized } = validateQuestionInput(raw, { requirePublishReady: true });
      const sig = normalized.classNumber && normalized.subject && normalized.questionText
        ? questionSignature(normalized.classNumber, normalized.subject, normalized.questionText)
        : '';

      let isDuplicate = false;
      if (sig) {
        if (existingSet.has(sig)) {
          isDuplicate = true;
          errors.push('Duplicate of an existing question in the Question Bank.');
        } else if (batchSeen.has(sig)) {
          isDuplicate = true;
          errors.push('Duplicate question within the uploaded file.');
        } else {
          batchSeen.add(sig);
        }
      }

      const status = isDuplicate ? 'duplicate' : (errors.length ? 'invalid' : 'valid');
      if (isDuplicate) duplicateCount += 1;
      else if (errors.length) invalidCount += 1;
      else validCount += 1;

      return {
        rowNumber,
        status,
        errors,
        question: normalized
      };
    });

    return {
      summary: {
        totalRows: rows.length,
        validQuestions: validCount,
        invalidQuestions: invalidCount,
        duplicateQuestions: duplicateCount
      },
      rows: evaluated
    };
  }

  function commitBulkQuestions(rows = [], actorId = 'admin') {
    const preview = previewBulkQuestions(rows);
    const validEntries = preview.rows.filter(r => r.status === 'valid');
    if (!validEntries.length) {
      return {
        ...preview.summary,
        importedCount: 0,
        importedIds: [],
        rejectedRows: preview.rows.filter(r => r.status !== 'valid')
      };
    }

    const now = new Date().toISOString();
    const importedIds = [];
    withTransaction(() => {
      const affectedPairs = new Map();
      const insertStmt = db.prepare(`
        INSERT INTO questions
          (question_id, class_number, olympiad, subject, chapter, topic, question_type, question_text,
           option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, marks, negative_marks,
           image_url, diagram_url, source_author, publication_status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const entry of validEntries) {
        const q = entry.question;
        const questionId = `q-${crypto.randomUUID().slice(0, 10)}`;
        insertStmt.run(
          questionId,
          q.classNumber,
          q.olympiad,
          q.subject,
          q.chapter,
          q.topic,
          q.questionType,
          q.questionText,
          q.optionA,
          q.optionB,
          q.optionC,
          q.optionD,
          q.correctAnswer,
          q.explanation,
          q.difficulty,
          q.marks,
          q.negativeMarks,
          q.imageUrl,
          q.diagramUrl,
          q.sourceAuthor,
          q.publicationStatus,
          now,
          now
        );
        ensureSubjectAndChapter({
          classNumber: q.classNumber,
          subjectName: q.subject,
          olympiadCode: q.olympiad,
          chapterName: q.chapter
        });
        affectedPairs.set(`${q.classNumber}::${q.subject.toLowerCase()}`, { classNumber: q.classNumber, subject: q.subject });
        importedIds.push(questionId);
      }

      for (const pair of affectedPairs.values()) {
        syncQuestionBankPracticeSet(pair);
      }

      logAudit({
        actorType: 'admin',
        actorId,
        action: 'QUESTIONS_BULK_IMPORTED',
        details: {
          totalRows: preview.summary.totalRows,
          importedCount: importedIds.length,
          invalidSkipped: preview.summary.invalidQuestions,
          duplicatesSkipped: preview.summary.duplicateQuestions
        }
      });
    });

    return {
      ...preview.summary,
      importedCount: importedIds.length,
      importedIds,
      rejectedRows: preview.rows.filter(r => r.status !== 'valid')
    };
  }

  // ---- Mock Test Builder & Exam Pattern Configuration ----
  function selectAutomaticQuestions({ classNumber, olympiad = '', subject, chapter = '', rules = [], difficulty = 'mixed', totalCount = 10 }) {
    const cls = parseClassValue(classNumber);
    if (cls === null || !String(subject || '').trim()) {
      throw new Error('Valid class (1–12) and subject are required for Automatic selection.');
    }

    const conditions = [
      'class_number = ?',
      'LOWER(subject) = LOWER(?)',
      "publication_status = 'published'"
    ];
    const params = [cls, String(subject).trim()];
    if (olympiad) {
      conditions.push("(olympiad = '' OR LOWER(olympiad) = LOWER(?))");
      params.push(String(olympiad).trim());
    }

    const pool = db.prepare(`SELECT * FROM questions WHERE ${conditions.join(' AND ')}`).all(...params).map(formatQuestionRow);
    const pickedIds = new Set();
    const chosen = [];

    const shuffle = arr => [...arr].sort(() => Math.random() - 0.5);

    if (Array.isArray(rules) && rules.length) {
      for (const rule of rules) {
        const ruleCount = Math.max(0, Math.round(Number(rule?.count || 0)));
        if (!ruleCount) continue;
        const rChapter = String(rule?.chapter || '').trim().toLowerCase();
        const rDiff = String(rule?.difficulty || 'mixed').trim().toLowerCase();
        const candidates = shuffle(pool).filter(q => {
          if (pickedIds.has(q.questionId)) return false;
          if (rChapter && q.chapter.toLowerCase() !== rChapter) return false;
          if (rDiff && rDiff !== 'mixed' && q.difficulty.toLowerCase() !== rDiff) return false;
          return true;
        });
        for (const q of candidates.slice(0, ruleCount)) {
          pickedIds.add(q.questionId);
          chosen.push(q);
        }
      }
    } else {
      const targetCount = Math.max(1, Math.round(Number(totalCount) || 10));
      const chFilter = String(chapter || '').trim().toLowerCase();
      const diffFilter = String(difficulty || 'mixed').trim().toLowerCase();
      const candidates = shuffle(pool).filter(q => {
        if (chFilter && q.chapter.toLowerCase() !== chFilter) return false;
        if (diffFilter && diffFilter !== 'mixed' && q.difficulty.toLowerCase() !== diffFilter) return false;
        return true;
      });
      for (const q of candidates.slice(0, targetCount)) {
        pickedIds.add(q.questionId);
        chosen.push(q);
      }
    }

    return chosen;
  }

  function listMockTests({ classNumber = null, olympiad = '', subject = '', includeUnpublished = false } = {}) {
    const conditions = [];
    const params = [];
    if (classNumber !== null && classNumber !== undefined && classNumber !== '') {
      const cls = parseClassValue(classNumber);
      if (cls !== null) {
        conditions.push('class_number = ?');
        params.push(cls);
      }
    }
    if (olympiad) {
      conditions.push('LOWER(olympiad) = LOWER(?)');
      params.push(String(olympiad).trim());
    }
    if (subject) {
      conditions.push('LOWER(subject) = LOWER(?)');
      params.push(String(subject).trim());
    }
    if (!includeUnpublished) {
      conditions.push("published_status = 'published'");
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(`SELECT * FROM mock_tests ${where} ORDER BY class_number ASC, updated_at DESC`)
      .all(...params)
      .map(formatMockTestRow);
  }

  function getMockTestById(testId, { includeQuestions = false } = {}) {
    const row = db.prepare('SELECT * FROM mock_tests WHERE test_id = ?').get(String(testId || '').trim());
    if (!row) return null;
    const formatted = formatMockTestRow(row);
    if (!includeQuestions) return formatted;
    const linked = db.prepare(`
      SELECT q.*, tq.sort_order, tq.marks_override, tq.negative_marks_override
      FROM test_questions tq
      JOIN questions q ON q.question_id = tq.question_id
      WHERE tq.test_id = ?
      ORDER BY tq.sort_order ASC
    `).all(formatted.testId).map(r => {
      const fq = formatQuestionRow(r);
      if (r.marks_override !== null && r.marks_override !== undefined) fq.marks = Number(r.marks_override);
      if (r.negative_marks_override !== null && r.negative_marks_override !== undefined) fq.negativeMarks = Number(r.negative_marks_override);
      return fq;
    });
    return { ...formatted, questions: linked };
  }

  function resolveMockTestForExam({ testId = '', classNumber, subject, olympiad = '' }) {
    if (testId) {
      return getMockTestById(testId, { includeQuestions: true });
    }
    const cls = parseClassValue(classNumber);
    if (cls === null || !subject) return null;
    const conditions = ["class_number = ?", "LOWER(subject) = LOWER(?)", "published_status = 'published'"];
    const params = [cls, String(subject).trim()];
    if (olympiad) {
      conditions.push("LOWER(olympiad) = LOWER(?)");
      params.push(String(olympiad).trim());
    }
    const row = db.prepare(`
      SELECT * FROM mock_tests
      WHERE ${conditions.join(' AND ')}
      ORDER BY updated_at DESC
      LIMIT 1
    `).get(...params);
    return row ? getMockTestById(row.test_id, { includeQuestions: true }) : null;
  }

  function saveMockTest(input, { testId = null, actorId = 'admin' } = {}) {
    const existing = testId ? getMockTestById(testId, { includeQuestions: true }) : null;
    if (testId && !existing) throw new Error('Mock test not found.');

    const testName = input?.testName !== undefined ? String(input.testName || '').trim() : existing?.testName;
    const classNumber = parseClassValue(input?.classNumber ?? existing?.classNumber);
    const olympiad = input?.olympiad !== undefined ? String(input.olympiad || '').trim() : (existing?.olympiad || '');
    const subject = input?.subject !== undefined ? String(input.subject || '').trim() : (existing?.subject || '');
    const chapter = input?.chapter !== undefined ? String(input.chapter || '').trim() : (existing?.chapter || '');
    const creationMode = input?.creationMode === 'automatic' ? 'automatic' : (existing?.creationMode || 'manual');
    const durationMinutes = Number(input?.durationMinutes ?? existing?.durationMinutes ?? 15);
    const marksPerQuestion = input?.marksPerQuestion !== undefined
      ? (input.marksPerQuestion === '' || input.marksPerQuestion === null ? null : Number(input.marksPerQuestion))
      : existing?.marksPerQuestion ?? null;
    const negativeMarks = Number(input?.negativeMarks ?? existing?.negativeMarks ?? 0);
    const difficulty = ['mixed', 'easy', 'medium', 'hard'].includes(String(input?.difficulty || existing?.difficulty || 'mixed').toLowerCase())
      ? String(input?.difficulty || existing?.difficulty || 'mixed').toLowerCase()
      : 'mixed';
    const accessType = String(input?.accessType || existing?.accessType || 'free').toLowerCase() === 'premium' ? 'premium' : 'free';
    const publishedStatus = (input?.publishedStatus !== undefined
      ? (input.publishedStatus === true || String(input.publishedStatus).toLowerCase() === 'published')
      : Boolean(existing?.publishedStatus)) ? 'published' : 'draft';
    const instructions = input?.instructions !== undefined ? String(input.instructions || '') : (existing?.instructions || '');
    const randomizeQuestions = input?.randomizeQuestions !== undefined ? (input.randomizeQuestions ? 1 : 0) : (existing?.randomizeQuestions ? 1 : 0);
    const randomizeOptions = input?.randomizeOptions !== undefined ? (input.randomizeOptions ? 1 : 0) : (existing?.randomizeOptions ? 1 : 0);
    const autoSubmit = input?.autoSubmit !== undefined ? (input.autoSubmit ? 1 : 0) : (existing?.autoSubmit !== false ? 1 : 0);
    const showExplanationAfterSubmit = input?.showExplanationAfterSubmit !== undefined
      ? (input.showExplanationAfterSubmit ? 1 : 0)
      : (existing?.showExplanationAfterSubmit !== false ? 1 : 0);

    if (!testName) throw new Error('Test name is required.');
    if (classNumber === null) throw new Error('Select a valid class between 1 and 12.');
    if (!subject) throw new Error('Subject is required.');
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) throw new Error('Test duration must be greater than 0 minutes.');
    if (marksPerQuestion !== null && (!Number.isFinite(marksPerQuestion) || marksPerQuestion <= 0)) {
      throw new Error('Marks per question must be greater than 0.');
    }
    if (!Number.isFinite(negativeMarks) || negativeMarks < 0) throw new Error('Negative marks must be 0 or greater.');

    let questionIds = [];
    if (Array.isArray(input?.questionIds)) {
      const seen = new Set();
      for (const id of input.questionIds) {
        const cleanId = String(id || '').trim();
        if (!cleanId || seen.has(cleanId)) continue;
        seen.add(cleanId);
        questionIds.push(cleanId);
      }
    } else if (creationMode === 'automatic' && (Array.isArray(input?.autoRules) || Number(input?.questionCount) > 0)) {
      const picked = selectAutomaticQuestions({
        classNumber,
        olympiad,
        subject,
        chapter,
        rules: input.autoRules || [],
        difficulty,
        totalCount: Number(input.questionCount || 10)
      });
      questionIds = picked.map(q => q.questionId);
    } else if (existing?.questions) {
      questionIds = existing.questions.map(q => q.questionId);
    }

    if (publishedStatus === 'published' && !questionIds.length) {
      throw new Error('Add at least one valid question before publishing a Mock Test.');
    }

    const questionRows = [];
    for (const qId of questionIds) {
      const q = db.prepare('SELECT * FROM questions WHERE question_id = ?').get(qId);
      if (!q) throw new Error(`Question ${qId} does not exist in Question Bank.`);
      if (publishedStatus === 'published' && q.publication_status !== 'published') {
        throw new Error(`Question "${q.question_text.slice(0, 40)}" is ${q.publication_status} and must be published first.`);
      }
      questionRows.push(q);
    }

    const computedTotalMarks = questionRows.reduce((sum, q) => {
      const qMarks = marksPerQuestion !== null ? marksPerQuestion : Number(q.marks || 1);
      return sum + qMarks;
    }, 0);

    const now = new Date().toISOString();
    const resolvedTestId = testId || `test-c${classNumber}-${slugify(olympiad || subject)}-${crypto.randomUUID().slice(0, 6)}`;

    withTransaction(() => {
      db.prepare(`
        INSERT INTO mock_tests
          (test_id, test_name, class_number, olympiad, subject, chapter, creation_mode, question_count, duration_minutes,
           marks_per_question, negative_marks, total_marks, difficulty, access_type, published_status, instructions,
           randomize_questions, randomize_options, auto_submit, show_explanation_after_submit, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(test_id) DO UPDATE SET
          test_name = excluded.test_name,
          class_number = excluded.class_number,
          olympiad = excluded.olympiad,
          subject = excluded.subject,
          chapter = excluded.chapter,
          creation_mode = excluded.creation_mode,
          question_count = excluded.question_count,
          duration_minutes = excluded.duration_minutes,
          marks_per_question = excluded.marks_per_question,
          negative_marks = excluded.negative_marks,
          total_marks = excluded.total_marks,
          difficulty = excluded.difficulty,
          access_type = excluded.access_type,
          published_status = excluded.published_status,
          instructions = excluded.instructions,
          randomize_questions = excluded.randomize_questions,
          randomize_options = excluded.randomize_options,
          auto_submit = excluded.auto_submit,
          show_explanation_after_submit = excluded.show_explanation_after_submit,
          updated_at = excluded.updated_at
      `).run(
        resolvedTestId, testName, classNumber, olympiad, subject, chapter, creationMode, questionRows.length, durationMinutes,
        marksPerQuestion, negativeMarks, Number(computedTotalMarks.toFixed(2)), difficulty, accessType, publishedStatus, instructions,
        randomizeQuestions, randomizeOptions, autoSubmit, showExplanationAfterSubmit, actorId, now, now
      );

      db.prepare('DELETE FROM test_questions WHERE test_id = ?').run(resolvedTestId);
      const insTQ = db.prepare('INSERT INTO test_questions (id, test_id, question_id, sort_order, marks_override, negative_marks_override) VALUES (?, ?, ?, ?, ?, ?)');
      questionRows.forEach((q, idx) => {
        insTQ.run(crypto.randomUUID(), resolvedTestId, q.question_id, idx + 1, marksPerQuestion, negativeMarks > 0 ? negativeMarks : null);
      });

      ensureSubjectAndChapter({ classNumber, subjectName: subject, olympiadCode: olympiad, chapterName: chapter });
      const saved = getMockTestById(resolvedTestId);
      syncTestAccessForMockTest(saved);
      syncQuestionBankPracticeSet({ classNumber, subject });

      logAudit({
        actorType: 'admin',
        actorId,
        action: testId ? (publishedStatus === 'published' ? 'MOCK_TEST_UPDATED_PUBLISHED' : 'MOCK_TEST_UPDATED') : 'MOCK_TEST_CREATED',
        details: { testId: resolvedTestId, testName, classNumber, subject, accessType, publishedStatus, questionCount: questionRows.length }
      });
    });

    return getMockTestById(resolvedTestId, { includeQuestions: true });
  }

  function deleteMockTest(testId, actorId = 'admin') {
    const existing = getMockTestById(testId);
    if (!existing) throw new Error('Mock test not found.');
    withTransaction(() => {
      db.prepare('DELETE FROM mock_tests WHERE test_id = ?').run(existing.testId);
      db.prepare('DELETE FROM test_access WHERE test_id = ?').run(existing.testId);
      if (existing.createdBy !== 'question-bank-auto-sync') {
        syncQuestionBankPracticeSet({ classNumber: existing.classNumber, subject: existing.subject });
      }
      logAudit({ actorType: 'admin', actorId, action: 'MOCK_TEST_DELETED', details: { testId: existing.testId, testName: existing.testName } });
    });
    return { deleted: true, testId: existing.testId };
  }

  function syncQuestionBankPracticeSet({ classNumber, subject }) {
    const cls = parseClassValue(classNumber);
    const cleanSubject = String(subject || '').trim();
    if (cls === null || !cleanSubject) return null;

    const autoTestId = `test-qb-c${cls}-${slugify(cleanSubject) || 'practice'}`.slice(0, 64);
    const standalone = db.prepare(`
      SELECT q.*
      FROM questions q
      WHERE q.class_number = ?
        AND LOWER(q.subject) = LOWER(?)
        AND q.publication_status = 'published'
        AND NOT EXISTS (
          SELECT 1
          FROM test_questions tq
          JOIN mock_tests m ON m.test_id = tq.test_id
          WHERE tq.question_id = q.question_id
            AND tq.test_id != ?
            AND m.published_status = 'published'
        )
      ORDER BY q.created_at ASC
    `).all(cls, cleanSubject, autoTestId);

    const existing = getMockTestById(autoTestId);

    if (!standalone.length) {
      if (existing && existing.createdBy === 'question-bank-auto-sync') {
        db.prepare('DELETE FROM test_questions WHERE test_id = ?').run(autoTestId);
        db.prepare('DELETE FROM test_access WHERE test_id = ?').run(autoTestId);
        db.prepare('DELETE FROM mock_tests WHERE test_id = ?').run(autoTestId);
      }
      return null;
    }

    const olympiad = existing?.olympiad || standalone.find(r => r.olympiad)?.olympiad || '';
    const testName = existing?.testName || `Class ${cls} ${olympiad ? `${olympiad} ` : ''}${cleanSubject} Practice`;
    const chapters = Array.from(new Set(standalone.map(r => String(r.chapter || '').trim()).filter(Boolean)));
    const totalMarks = Number(standalone.reduce((sum, r) => sum + Number(r.marks || 1), 0).toFixed(2));
    const negativeMarks = Math.max(0, ...standalone.map(r => Number(r.negative_marks || 0)));
    const durationMinutes = existing?.durationMinutes || Math.max(5, Math.min(60, standalone.length * 2));
    const accessType = existing?.accessType || 'free';
    const publishedStatus = existing ? (existing.publishedStatus ? 'published' : 'draft') : 'published';
    const instructions = existing?.instructions || 'Read each question carefully. The timer starts once you enter the exam and submits automatically on expiry.';
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO mock_tests
        (test_id, test_name, class_number, olympiad, subject, chapter, creation_mode, question_count, duration_minutes,
         marks_per_question, negative_marks, total_marks, difficulty, access_type, published_status, instructions,
         randomize_questions, randomize_options, auto_submit, show_explanation_after_submit, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, ?, NULL, ?, ?, 'mixed', ?, ?, ?, 1, 0, 1, 1, 'question-bank-auto-sync', ?, ?)
      ON CONFLICT(test_id) DO UPDATE SET
        question_count = excluded.question_count,
        chapter = excluded.chapter,
        total_marks = excluded.total_marks,
        negative_marks = excluded.negative_marks,
        updated_at = excluded.updated_at
    `).run(
      autoTestId,
      testName,
      cls,
      olympiad,
      cleanSubject,
      chapters.join(', '),
      standalone.length,
      durationMinutes,
      negativeMarks,
      totalMarks,
      accessType,
      publishedStatus,
      instructions,
      now,
      now
    );

    db.prepare('DELETE FROM test_questions WHERE test_id = ?').run(autoTestId);
    const insTQ = db.prepare('INSERT INTO test_questions (id, test_id, question_id, sort_order) VALUES (?, ?, ?, ?)');
    standalone.forEach((row, idx) => {
      insTQ.run(crypto.randomUUID(), autoTestId, row.question_id, idx + 1);
    });

    const saved = getMockTestById(autoTestId);
    if (saved) syncTestAccessForMockTest(saved);
    return saved;
  }

  function syncAllQuestionBankPracticeSets() {
    const pairs = db.prepare(`
      SELECT DISTINCT class_number, subject
      FROM questions
      WHERE publication_status = 'published'
    `).all();
    withTransaction(() => {
      for (const pair of pairs) {
        syncQuestionBankPracticeSet({ classNumber: pair.class_number, subject: pair.subject });
      }
    });
  }

  // ---- Attempt Snapshot & Grading Persistence ----
  function createAttemptSnapshot({
    attemptId,
    userId = null,
    isGuest = false,
    testId = '',
    classNumber,
    olympiad = '',
    subject,
    examName,
    snapshotQuestions,
    showExplanationAfterSubmit = true
  }) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO exam_attempts
        (attempt_id, user_id, is_guest, test_id, class_number, olympiad, subject, exam_name, started_at, status, questions_snapshot_json, show_explanation_after_submit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_progress', ?, ?)
    `).run(
      attemptId,
      userId || null,
      isGuest ? 1 : 0,
      testId || '',
      classNumber,
      olympiad || '',
      subject,
      examName,
      now,
      JSON.stringify(snapshotQuestions || []),
      showExplanationAfterSubmit ? 1 : 0
    );
  }

  function getAttemptSnapshotRecord(attemptId) {
    const row = db.prepare('SELECT * FROM exam_attempts WHERE attempt_id = ?').get(String(attemptId || '').trim());
    if (!row) return null;
    return {
      attemptId: row.attempt_id,
      userId: row.user_id || null,
      isGuest: Boolean(row.is_guest),
      testId: row.test_id || '',
      classNumber: Number(row.class_number),
      olympiad: row.olympiad || '',
      subject: row.subject,
      examName: row.exam_name,
      startedAt: row.started_at,
      submittedAt: row.submitted_at || '',
      status: row.status,
      showExplanationAfterSubmit: Boolean(row.show_explanation_after_submit),
      questionsSnapshot: safeJsonParse(row.questions_snapshot_json, []),
      timeTakenSeconds: row.time_taken_seconds !== null ? Number(row.time_taken_seconds) : null
    };
  }

  function recordSubmittedAttempt({
    attemptId,
    userId = null,
    isGuest = false,
    studentName,
    studentEmail = '',
    testId = '',
    classNumber,
    olympiad = '',
    subject,
    examName,
    questionsSnapshot = [],
    review = [],
    result,
    negativeDeducted = 0,
    showExplanationAfterSubmit = true
  }) {
    const now = result?.submittedAt || new Date().toISOString();
    withTransaction(() => {
      const existingAttempt = db.prepare('SELECT attempt_id FROM exam_attempts WHERE attempt_id = ?').get(attemptId);
      if (existingAttempt) {
        db.prepare(`
          UPDATE exam_attempts
          SET status = 'submitted', submitted_at = ?, time_taken_seconds = ?
          WHERE attempt_id = ?
        `).run(now, result?.timeTakenSeconds ?? null, attemptId);
      } else {
        db.prepare(`
          INSERT INTO exam_attempts
            (attempt_id, user_id, is_guest, test_id, class_number, olympiad, subject, exam_name, started_at, submitted_at, status, questions_snapshot_json, show_explanation_after_submit, time_taken_seconds)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?, ?)
        `).run(
          attemptId,
          userId || null,
          isGuest ? 1 : 0,
          testId || '',
          classNumber,
          olympiad || '',
          subject,
          examName,
          now,
          now,
          JSON.stringify(questionsSnapshot || []),
          showExplanationAfterSubmit ? 1 : 0,
          result?.timeTakenSeconds ?? null
        );
      }

      const insAns = db.prepare(`
        INSERT OR REPLACE INTO exam_answers
          (answer_id, attempt_id, question_id, question_order, selected_option, correct_option, is_correct, marks_awarded, negative_applied)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      review.forEach((item, idx) => {
        const neg = item.marksAwarded < 0 ? Math.abs(Number(item.marksAwarded)) : 0;
        insAns.run(
          crypto.randomUUID(),
          attemptId,
          String(item.questionId || idx + 1),
          idx + 1,
          String(item.selectedOption || ''),
          String(item.correctOption || ''),
          item.status === 'correct' ? 1 : 0,
          Number(item.marksAwarded || 0),
          neg
        );
      });

      db.prepare(`
        INSERT OR REPLACE INTO results
          (result_id, attempt_id, user_id, is_guest, student_name, student_email, test_id, class_number, olympiad, subject, exam_name,
           total_questions, attempted_count, correct_count, wrong_count, unattempted_count, marks_obtained, total_marks,
           negative_deducted, percentage, grade, performance_label, time_taken_seconds, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        attemptId,
        userId || null,
        isGuest ? 1 : 0,
        studentName,
        studentEmail,
        testId || '',
        classNumber,
        olympiad || '',
        subject,
        examName,
        Number(result.totalQuestions || 0),
        Number(result.attempted || 0),
        Number(result.correct || 0),
        Number(result.wrong || 0),
        Number(result.unattempted || 0),
        Number(result.marksObtained || 0),
        Number(result.totalMarks || 0),
        Number(negativeDeducted || 0),
        Number(result.percentage || 0),
        String(result.grade || ''),
        String(result.performanceLabel || ''),
        result.timeTakenSeconds ?? null,
        now
      );
    });
  }

  // ---- Student & Result Management ----
  function listAdminResults({ classNumber = '', olympiad = '', subject = '', testId = '', date = '', studentQuery = '', subscriptionStatus = 'all' } = {}) {
    syncExpiredSubscriptions();
    const conditions = [];
    const params = [];
    if (classNumber) {
      const cls = parseClassValue(classNumber);
      if (cls !== null) {
        conditions.push('r.class_number = ?');
        params.push(cls);
      }
    }
    if (olympiad) {
      conditions.push('LOWER(r.olympiad) = LOWER(?)');
      params.push(String(olympiad).trim());
    }
    if (subject) {
      conditions.push('LOWER(r.subject) = LOWER(?)');
      params.push(String(subject).trim());
    }
    if (testId) {
      conditions.push('r.test_id = ?');
      params.push(String(testId).trim());
    }
    if (date) {
      conditions.push('substr(r.submitted_at, 1, 10) = ?');
      params.push(String(date).trim());
    }
    if (studentQuery) {
      const like = `%${String(studentQuery).trim().toLowerCase()}%`;
      conditions.push('(LOWER(r.student_name) LIKE ? OR LOWER(r.student_email) LIKE ? OR LOWER(COALESCE(r.user_id, \'\')) LIKE ? OR LOWER(r.attempt_id) LIKE ?)');
      params.push(like, like, like, like);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db.prepare(`
      SELECT r.*
      FROM results r
      ${where}
      ORDER BY r.submitted_at DESC
      LIMIT 500
    `).all(...params);

    return rows
      .map(r => {
        const sub = r.user_id ? getUserSubscriptionSummary(r.user_id) : null;
        return {
          resultId: r.result_id,
          attemptId: r.attempt_id,
          userId: r.user_id || '',
          isGuest: Boolean(r.is_guest),
          studentName: r.student_name,
          studentEmail: r.student_email || '',
          testId: r.test_id || '',
          classNumber: Number(r.class_number),
          olympiad: r.olympiad || '',
          subject: r.subject,
          examName: r.exam_name,
          totalQuestions: Number(r.total_questions),
          attempted: Number(r.attempted_count),
          correct: Number(r.correct_count),
          wrong: Number(r.wrong_count),
          unattempted: Number(r.unattempted_count),
          marksObtained: Number(r.marks_obtained),
          totalMarks: Number(r.total_marks),
          negativeDeducted: Number(r.negative_deducted || 0),
          percentage: Number(r.percentage),
          grade: r.grade,
          performanceLabel: r.performance_label,
          timeTakenSeconds: r.time_taken_seconds !== null ? Number(r.time_taken_seconds) : null,
          submittedAt: r.submitted_at,
          subscriptionStatus: sub ? (sub.isPremium ? 'premium' : sub.status) : 'guest'
        };
      })
      .filter(item => {
        if (subscriptionStatus === 'all') return true;
        if (subscriptionStatus === 'premium') return item.subscriptionStatus === 'premium';
        return item.subscriptionStatus === subscriptionStatus;
      });
  }

  function getAdminStudentProfile(userId) {
    const user = db.prepare('SELECT * FROM users WHERE user_id = ?').get(String(userId || '').trim());
    if (!user) throw new Error('Student account not found.');
    const subscription = getUserSubscriptionSummary(user.user_id);
    const payments = subscriptionStore.getUserPayments(user.user_id);
    const results = listAdminResults({ studentQuery: user.user_id }).filter(r => r.userId === user.user_id);
    return {
      student: {
        userId: user.user_id,
        name: user.name,
        email: user.email,
        mobile: user.mobile_number || '',
        createdAt: user.created_at
      },
      subscription,
      payments,
      results
    };
  }

  function normalizeInteractiveLessonPayload(raw = {}) {
    const classNumber = parseClassValue(raw.classNumber ?? raw.class);
    if (!classNumber) throw new Error('Class must be between 1 and 12.');
    const rawSubj = String(raw.subject || 'Mathematics').trim();
    const subjectLower = rawSubj.toLowerCase();
    const subject = subjectLower.includes('sci')
      ? 'Science'
      : subjectLower.includes('eng')
        ? 'English'
        : rawSubj || 'Mathematics';
    const chapter = String(raw.chapter || '').trim();
    if (!chapter) throw new Error('Chapter title is required.');
    const durationLabel = String(raw.durationLabel || '').trim() || '4 min';
    const keyFormula = String(raw.keyFormula || '').trim();
    const visualType = String(raw.visualType || (subject === 'Science' ? 'science' : subject === 'English' ? 'english' : 'formula')).trim();
    const published = raw.published === false || Number(raw.published) === 0 ? 0 : 1;

    const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
    if (!rawScenes.length) throw new Error('Add at least one lesson scene.');
    if (rawScenes.length > 12) throw new Error('A lesson can have at most 12 scenes.');

    const scenes = rawScenes.map((sc, idx) => {
      const tag = String(sc?.tag || `Step ${idx + 1}`).trim() || `Step ${idx + 1}`;
      const title = String(sc?.title || '').trim();
      const narration = String(sc?.narration || '').trim();
      const caption = String(sc?.caption || '').trim() || narration;
      const imageUrl = String(sc?.imageUrl || '').trim();
      if (!title) throw new Error(`Scene ${idx + 1}: title is required.`);
      if (!narration) throw new Error(`Scene ${idx + 1}: narration text is required.`);

      const bullets = Array.isArray(sc?.bullets)
        ? sc.bullets.map(b => String(b || '').trim()).filter(Boolean).slice(0, 8)
        : String(sc?.bullets || '').split(/\r?\n/).map(b => b.trim()).filter(Boolean).slice(0, 8);

      let quiz = null;
      if (sc?.quiz && String(sc.quiz.question || '').trim()) {
        const opts = Array.isArray(sc.quiz.options)
          ? sc.quiz.options.map(o => String(o || '').trim())
          : [];
        if (opts.length !== 4 || opts.some(o => !o)) {
          throw new Error(`Scene ${idx + 1} Mini-Quiz: provide all 4 answer options (A–D).`);
        }
        const correctIndex = Number(sc.quiz.correctIndex);
        if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
          throw new Error(`Scene ${idx + 1} Mini-Quiz: choose the correct option (A–D).`);
        }
        quiz = {
          question: String(sc.quiz.question).trim(),
          options: opts,
          correctIndex,
          feedback: String(sc.quiz.feedback || '').trim() || `Option ${['A', 'B', 'C', 'D'][correctIndex]} is correct!`
        };
      }

      return {
        tag,
        title,
        narration,
        caption,
        ...(imageUrl ? { imageUrl } : {}),
        ...(bullets.length ? { bullets } : {}),
        ...(quiz ? { quiz } : {})
      };
    });

    return {
      classNumber,
      subject,
      chapter,
      durationLabel,
      keyFormula,
      visualType,
      published,
      scenes
    };
  }

  function mapInteractiveLessonRow(row) {
    if (!row) return null;
    return {
      lessonId: row.lesson_id,
      classNumber: Number(row.class_number),
      subject: row.subject,
      chapter: row.chapter,
      durationLabel: row.duration_label || '4 min',
      keyFormula: row.key_formula || '',
      visualType: row.visual_type || 'formula',
      scenes: safeJsonParse(row.scenes_json, []),
      published: Boolean(row.published),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function listInteractiveLessons({ classNumber, subject, publishedOnly = false } = {}) {
    const where = [];
    const params = [];
    const parsedClass = classNumber ? parseClassValue(classNumber) : null;
    if (parsedClass) {
      where.push('class_number = ?');
      params.push(parsedClass);
    }
    if (subject && String(subject).trim() && String(subject).trim().toLowerCase() !== 'all') {
      where.push('LOWER(subject) = ?');
      params.push(String(subject).trim().toLowerCase());
    }
    if (publishedOnly) {
      where.push('published = 1');
    }
    const sql = `
      SELECT * FROM interactive_lessons
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY class_number ASC, subject ASC, updated_at DESC
    `;
    return db.prepare(sql).all(...params).map(mapInteractiveLessonRow);
  }

  function saveInteractiveLesson(raw = {}, { lessonId = '', actorId = 'admin' } = {}) {
    const data = normalizeInteractiveLessonPayload(raw);
    const now = new Date().toISOString();
    const existingById = lessonId
      ? db.prepare('SELECT lesson_id FROM interactive_lessons WHERE lesson_id = ?').get(String(lessonId).trim())
      : null;
    const existingByTuple = db.prepare(
      'SELECT lesson_id FROM interactive_lessons WHERE class_number = ? AND LOWER(subject) = ? AND LOWER(chapter) = ?'
    ).get(data.classNumber, data.subject.toLowerCase(), data.chapter.toLowerCase());

    const targetId = existingById?.lesson_id || existingByTuple?.lesson_id || `lesson-${slugify(data.subject)}-${data.classNumber}-${slugify(data.chapter)}-${crypto.randomBytes(2).toString('hex')}`;

    withTransaction(() => {
      if (existingById || existingByTuple) {
        db.prepare(`
          UPDATE interactive_lessons
          SET class_number = ?, subject = ?, chapter = ?, duration_label = ?, key_formula = ?, visual_type = ?, scenes_json = ?, published = ?, updated_at = ?
          WHERE lesson_id = ?
        `).run(
          data.classNumber,
          data.subject,
          data.chapter,
          data.durationLabel,
          data.keyFormula,
          data.visualType,
          JSON.stringify(data.scenes),
          data.published,
          now,
          targetId
        );
      } else {
        db.prepare(`
          INSERT INTO interactive_lessons
            (lesson_id, class_number, subject, chapter, duration_label, key_formula, visual_type, scenes_json, published, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          targetId,
          data.classNumber,
          data.subject,
          data.chapter,
          data.durationLabel,
          data.keyFormula,
          data.visualType,
          JSON.stringify(data.scenes),
          data.published,
          now,
          now
        );
      }
      logAudit('admin', actorId, 'save_interactive_lesson', '', {
        lessonId: targetId,
        classNumber: data.classNumber,
        subject: data.subject,
        chapter: data.chapter,
        sceneCount: data.scenes.length
      });
    });

    return mapInteractiveLessonRow(
      db.prepare('SELECT * FROM interactive_lessons WHERE lesson_id = ?').get(targetId)
    );
  }

  function deleteInteractiveLesson(lessonId, actorId = 'admin') {
    const cleanId = String(lessonId || '').trim();
    if (!cleanId) throw new Error('Lesson ID is required.');
    const existing = db.prepare('SELECT * FROM interactive_lessons WHERE lesson_id = ?').get(cleanId);
    if (!existing) throw new Error('Interactive lesson not found.');
    withTransaction(() => {
      db.prepare('DELETE FROM interactive_lessons WHERE lesson_id = ?').run(cleanId);
      logAudit('admin', actorId, 'delete_interactive_lesson', '', {
        lessonId: cleanId,
        classNumber: existing.class_number,
        subject: existing.subject,
        chapter: existing.chapter
      });
    });
    return { deleted: true, lessonId: cleanId };
  }

  return {
    bootstrapFromLegacyQuestions,
    bootstrapFromWorkbookRows,
    bootstrapLegacyResults,
    listAdminRoles,
    listAdminAccounts,
    createAdminAccount,
    updateAdminAccountStatus,
    authenticateAdminAccount,
    getAdminDashboardMetrics,
    getCatalogOverview,
    updateClassStatus,
    saveOlympiadCategory,
    assignSubjectToClass,
    addChapterToClassSubject,
    deleteChapter,
    listQuestions,
    getQuestionById,
    createQuestion,
    updateQuestion,
    duplicateQuestion,
    deleteQuestion,
    previewBulkQuestions,
    commitBulkQuestions,
    selectAutomaticQuestions,
    listMockTests,
    getMockTestById,
    resolveMockTestForExam,
    saveMockTest,
    deleteMockTest,
    syncAllQuestionBankPracticeSets,
    createAttemptSnapshot,
    getAttemptSnapshotRecord,
    recordSubmittedAttempt,
    listAdminResults,
    getAdminStudentProfile,
    listInteractiveLessons,
    saveInteractiveLesson,
    deleteInteractiveLesson,
    parseClassValue
  };
}
