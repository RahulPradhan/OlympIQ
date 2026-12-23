import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminQuestionBankTab, AdminCatalogTab, downloadWithAdminAuth } from './AdminCatalogImport.jsx';
import { formatDateTime, formatShortDate } from './SubscriptionViews.jsx';
import { PortalFooter } from './PortalNavPages.jsx';
import { BUILT_IN_LESSON_IMAGES } from './lessonContent.js';

function formatInr(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

function makeBlankScene(index = 0) {
  const defaultTags = ['Concept', 'Visual Rule', 'Worked Example', 'Quick Check', 'Exam Tip'];
  return {
    tag: defaultTags[index] || `Step ${index + 1}`,
    title: '',
    narration: '',
    caption: '',
    imageUrl: '',
    bulletsText: '',
    hasQuiz: false,
    quizQuestion: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctIndex: 0,
    quizFeedback: ''
  };
}

function fileToCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxW = 680;
        const scale = Math.min(1, maxW / Math.max(1, img.width));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function AdminInteractiveLessonsTab({ request, adminHeaders, canWrite }) {
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');
  const [editingId, setEditingId] = useState('');

  const [form, setForm] = useState({
    classNumber: 5,
    subject: 'Science',
    chapter: '',
    durationLabel: '4 min',
    keyFormula: '',
    published: true,
    scenes: [makeBlankScene(0), makeBlankScene(1)]
  });

  async function loadLessons() {
    setLoading(true);
    setError('');
    try {
      const data = await request('/admin/lessons', { headers: adminHeaders });
      setLessons(Array.isArray(data?.lessons) ? data.lessons : []);
    } catch (err) {
      setError(err.message || 'Could not load interactive lessons.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLessons();
  }, []);

  function startNewLesson() {
    setEditingId('');
    setNotice('');
    setError('');
    setForm({
      classNumber: Number(filterClass) || 5,
      subject: filterSubject !== 'all' ? filterSubject : 'Science',
      chapter: '',
      durationLabel: '4 min',
      keyFormula: '',
      published: true,
      scenes: [makeBlankScene(0), makeBlankScene(1)]
    });
  }

  function editLesson(item) {
    setEditingId(item.lessonId);
    setNotice('');
    setError('');
    setForm({
      classNumber: Number(item.classNumber || 5),
      subject: item.subject || 'Science',
      chapter: item.chapter || '',
      durationLabel: item.durationLabel || '4 min',
      keyFormula: item.keyFormula || '',
      published: item.published !== false,
      scenes: (Array.isArray(item.scenes) && item.scenes.length ? item.scenes : [makeBlankScene(0)]).map((sc, i) => ({
        tag: sc.tag || `Step ${i + 1}`,
        title: sc.title || '',
        narration: sc.narration || '',
        caption: sc.caption || '',
        imageUrl: sc.imageUrl || '',
        bulletsText: Array.isArray(sc.bullets) ? sc.bullets.join('\n') : '',
        hasQuiz: Boolean(sc.quiz?.question),
        quizQuestion: sc.quiz?.question || '',
        optionA: sc.quiz?.options?.[0] || '',
        optionB: sc.quiz?.options?.[1] || '',
        optionC: sc.quiz?.options?.[2] || '',
        optionD: sc.quiz?.options?.[3] || '',
        correctIndex: Number.isInteger(sc.quiz?.correctIndex) ? sc.quiz.correctIndex : 0,
        quizFeedback: sc.quiz?.feedback || ''
      }))
    });
  }

  function updateScene(idx, patch) {
    setForm(prev => ({
      ...prev,
      scenes: prev.scenes.map((sc, i) => (i === idx ? { ...sc, ...patch } : sc))
    }));
  }

  async function handleSceneImageFile(idx, event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      updateScene(idx, { imageUrl: dataUrl });
    } catch (err) {
      setError(err.message || 'Could not load image.');
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!canWrite) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        classNumber: Number(form.classNumber),
        subject: form.subject,
        chapter: form.chapter.trim(),
        durationLabel: form.durationLabel.trim() || '4 min',
        keyFormula: form.keyFormula.trim(),
        published: form.published,
        scenes: form.scenes.map(sc => ({
          tag: sc.tag.trim() || 'Concept',
          title: sc.title.trim(),
          narration: sc.narration.trim(),
          caption: sc.caption.trim() || sc.narration.trim(),
          imageUrl: sc.imageUrl.trim(),
          bullets: sc.bulletsText.split(/\r?\n/).map(b => b.trim()).filter(Boolean),
          quiz: sc.hasQuiz && sc.quizQuestion.trim() ? {
            question: sc.quizQuestion.trim(),
            options: [sc.optionA.trim(), sc.optionB.trim(), sc.optionC.trim(), sc.optionD.trim()],
            correctIndex: Number(sc.correctIndex || 0),
            feedback: sc.quizFeedback.trim()
          } : null
        }))
      };

      const path = editingId ? `/admin/lessons/${encodeURIComponent(editingId)}` : '/admin/lessons';
      const method = editingId ? 'PUT' : 'POST';
      const res = await request(path, {
        method,
        headers: adminHeaders,
        body: JSON.stringify(payload)
      });
      setNotice(`Saved interactive lesson "${res.lesson?.chapter || payload.chapter}" (Class ${payload.classNumber} · ${payload.subject}).`);
      if (res.lesson) editLesson(res.lesson);
      await loadLessons();
    } catch (err) {
      setError(err.message || 'Could not save interactive lesson.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(lessonId, label) {
    if (!canWrite) return;
    setError('');
    setNotice('');
    try {
      await request(`/admin/lessons/${encodeURIComponent(lessonId)}`, {
        method: 'DELETE',
        headers: adminHeaders
      });
      if (editingId === lessonId) startNewLesson();
      setNotice(`Deleted lesson "${label}".`);
      await loadLessons();
    } catch (err) {
      setError(err.message || 'Could not delete lesson.');
    }
  }

  const visibleLessons = lessons.filter(l => {
    if (filterClass && String(l.classNumber) !== String(filterClass)) return false;
    if (filterSubject !== 'all' && String(l.subject || '').toLowerCase() !== filterSubject.toLowerCase()) return false;
    return true;
  });

  return (
    <div className="admin-pane-stack">
      <div className="admin-section-toolbar">
        <div>
          <h2>Interactive Audio &amp; Visual Lessons Editor</h2>
          <p className="muted small">Create class-specific chapters with voiceover narration, storybook images, and mini-quizzes—no code needed.</p>
        </div>
        {canWrite && (
          <button type="button" className="primary" onClick={startNewLesson}>+ New Interactive Lesson</button>
        )}
      </div>

      {error && <div className="error">{error}</div>}
      {notice && <div className="notice-banner">{notice}</div>}

      <div className="admin-pane-grid admin-lessons-layout">
        <div className="admin-side-form">
          <div className="admin-table-head-bar">
            <h3>Saved Custom Lessons ({visibleLessons.length})</h3>
          </div>
          <div className="admin-mini-filters">
            <select value={filterClass} onChange={e => setFilterClass(e.target.value)}>
              <option value="">All Classes</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(c => <option key={c} value={c}>Class {c}</option>)}
            </select>
            <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}>
              <option value="all">All Subjects</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Science">Science</option>
              <option value="English">English</option>
            </select>
          </div>
          <div className="admin-students-mini">
            {loading ? (
              <p className="muted small">Loading lessons…</p>
            ) : visibleLessons.length === 0 ? (
              <p className="muted small">No custom lessons created yet. Use the editor to add your first class-specific lesson!</p>
            ) : visibleLessons.map(item => (
              <div key={item.lessonId} className={`admin-lesson-list-item${editingId === item.lessonId ? ' is-selected' : ''}`}>
                <button type="button" className="admin-lesson-list-btn" onClick={() => editLesson(item)}>
                  <strong>Class {item.classNumber} · {item.subject}</strong>
                  <span>{item.chapter}</span>
                  <small>{item.scenes?.length || 0} scenes · {item.published ? 'Published' : 'Draft'}</small>
                </button>
                {canWrite && (
                  <button
                    type="button"
                    className="secondary admin-head-link-btn"
                    onClick={() => handleDelete(item.lessonId, item.chapter)}
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <form className="admin-side-form admin-lesson-editor-form" onSubmit={handleSave}>
          <div className="admin-table-head-bar">
            <h3>{editingId ? 'Edit Interactive Lesson' : 'Create Interactive Lesson'}</h3>
            {editingId && <span className="status-pill status-captured">Editing Saved Lesson</span>}
          </div>

          <div className="admin-lesson-meta-grid">
            <label>
              Class
              <select value={form.classNumber} onChange={e => setForm(f => ({ ...f, classNumber: Number(e.target.value) }))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(c => <option key={c} value={c}>Class {c}</option>)}
              </select>
            </label>
            <label>
              Subject
              <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="English">English</option>
              </select>
            </label>
            <label>
              Duration Label
              <input value={form.durationLabel} onChange={e => setForm(f => ({ ...f, durationLabel: e.target.value }))} placeholder="e.g. 4 min" />
            </label>
          </div>

          <label>
            Chapter Name (shown in Prep Guide playlist)
            <input value={form.chapter} onChange={e => setForm(f => ({ ...f, chapter: e.target.value }))} placeholder="e.g. Photosynthesis & Plant Food" required />
          </label>

          <label>
            Key Formula / Golden Takeaway
            <input value={form.keyFormula} onChange={e => setForm(f => ({ ...f, keyFormula: e.target.value }))} placeholder="e.g. Sunlight + Water + CO₂ → Food + Oxygen" />
          </label>

          <label className="checkbox-row">
            <input type="checkbox" checked={form.published} onChange={e => setForm(f => ({ ...f, published: e.target.checked }))} />
            <span>Published (visible immediately in Preparation Guide)</span>
          </label>

          <div className="admin-lesson-scenes-head">
            <strong>Lesson Scenes ({form.scenes.length})</strong>
            <button type="button" className="secondary admin-head-link-btn" onClick={() => setForm(f => ({ ...f, scenes: [...f.scenes, makeBlankScene(f.scenes.length)] }))}>
              + Add Scene
            </button>
          </div>

          <div className="admin-lesson-scenes-list">
            {form.scenes.map((sc, idx) => (
              <div key={idx} className="admin-lesson-scene-box">
                <div className="admin-lesson-scene-top">
                  <strong>Scene {idx + 1}</strong>
                  {form.scenes.length > 1 && (
                    <button
                      type="button"
                      className="secondary admin-head-link-btn"
                      onClick={() => setForm(f => ({ ...f, scenes: f.scenes.filter((_, i) => i !== idx) }))}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="admin-lesson-meta-grid">
                  <label>
                    Step Tag
                    <input value={sc.tag} onChange={e => updateScene(idx, { tag: e.target.value })} placeholder="Concept / Visual Rule / Quick Check" />
                  </label>
                  <label className="admin-lesson-col-span-2">
                    Scene Title
                    <input value={sc.title} onChange={e => updateScene(idx, { title: e.target.value })} placeholder="e.g. How Leaves Cook Food" required />
                  </label>
                </div>

                <label>
                  Voiceover Narration (read aloud in Audio Lesson)
                  <textarea rows={2} value={sc.narration} onChange={e => updateScene(idx, { narration: e.target.value })} placeholder="Friendly spoken explanation for students…" required />
                </label>

                <label>
                  Screen Caption Summary
                  <input value={sc.caption} onChange={e => updateScene(idx, { caption: e.target.value })} placeholder="Short highlighted takeaway on screen" />
                </label>

                <label>
                  Bullet Points (one per line, optional)
                  <textarea rows={2} value={sc.bulletsText} onChange={e => updateScene(idx, { bulletsText: e.target.value })} placeholder={'Point 1\nPoint 2'} />
                </label>

                <div className="admin-lesson-img-picker">
                  <label>
                    Scene Illustration Image URL (or pick / upload below)
                    <input value={sc.imageUrl} onChange={e => updateScene(idx, { imageUrl: e.target.value })} placeholder="/lessons/science-nature.jpg or https://..." />
                  </label>
                  <div className="admin-lesson-img-tools">
                    <div className="admin-lesson-builtin-chips">
                      {BUILT_IN_LESSON_IMAGES.map(preset => (
                        <button
                          key={preset.id}
                          type="button"
                          className={`admin-lesson-preset-btn${sc.imageUrl === preset.url ? ' is-active' : ''}`}
                          onClick={() => updateScene(idx, { imageUrl: preset.url })}
                        >
                          {preset.label}
                        </button>
                      ))}
                      {sc.imageUrl && (
                        <button type="button" className="admin-lesson-preset-btn" onClick={() => updateScene(idx, { imageUrl: '' })}>
                          Clear Image
                        </button>
                      )}
                    </div>
                    <label className="admin-upload-inline-btn">
                      <span>Upload Image…</span>
                      <input type="file" accept="image/*" onChange={e => handleSceneImageFile(idx, e)} />
                    </label>
                  </div>
                  {sc.imageUrl && (
                    <div className="admin-lesson-img-preview">
                      <img src={sc.imageUrl} alt={`Scene ${idx + 1} preview`} />
                    </div>
                  )}
                </div>

                <label className="checkbox-row">
                  <input type="checkbox" checked={sc.hasQuiz} onChange={e => updateScene(idx, { hasQuiz: e.target.checked })} />
                  <span>Include Interactive Mini-Quiz in this scene</span>
                </label>

                {sc.hasQuiz && (
                  <div className="admin-lesson-quiz-fields">
                    <label>
                      Quiz Question
                      <input value={sc.quizQuestion} onChange={e => updateScene(idx, { quizQuestion: e.target.value })} placeholder="Question shown on stage" />
                    </label>
                    <div className="admin-lesson-quiz-opts">
                      <label>Option A<input value={sc.optionA} onChange={e => updateScene(idx, { optionA: e.target.value })} /></label>
                      <label>Option B<input value={sc.optionB} onChange={e => updateScene(idx, { optionB: e.target.value })} /></label>
                      <label>Option C<input value={sc.optionC} onChange={e => updateScene(idx, { optionC: e.target.value })} /></label>
                      <label>Option D<input value={sc.optionD} onChange={e => updateScene(idx, { optionD: e.target.value })} /></label>
                    </div>
                    <div className="admin-lesson-meta-grid">
                      <label>
                        Correct Answer
                        <select value={sc.correctIndex} onChange={e => updateScene(idx, { correctIndex: Number(e.target.value) })}>
                          <option value={0}>Option A</option>
                          <option value={1}>Option B</option>
                          <option value={2}>Option C</option>
                          <option value={3}>Option D</option>
                        </select>
                      </label>
                      <label className="admin-lesson-col-span-2">
                        Explanation Feedback
                        <input value={sc.quizFeedback} onChange={e => updateScene(idx, { quizFeedback: e.target.value })} placeholder="Why that answer is correct!" />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="modal-actions">
            {editingId && (
              <button type="button" className="secondary" onClick={startNewLesson}>Cancel Edit</button>
            )}
            <button type="submit" className="primary" disabled={!canWrite || saving}>
              {saving ? 'Saving Lesson…' : editingId ? 'Update Interactive Lesson' : 'Save Interactive Lesson'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MockTestBuilderTab({ request, adminHeaders, catalog, canWrite, onChanged }) {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editingTestId, setEditingTestId] = useState('');
  const [showBuilder, setShowBuilder] = useState(false);
  const [previewTest, setPreviewTest] = useState(null);

  const emptyForm = {
    testName: '',
    classNumber: 5,
    olympiad: 'NSO',
    subject: 'Science',
    chapter: '',
    creationMode: 'manual',
    questionCount: 5,
    durationMinutes: 30,
    marksPerQuestion: '',
    negativeMarks: 0,
    difficulty: 'mixed',
    accessType: 'free',
    publishedStatus: 'draft',
    instructions: 'Read every question carefully. No negative marking unless specified above. Timer auto-submits when time ends.',
    randomizeQuestions: true,
    randomizeOptions: false,
    autoSubmit: true,
    showExplanationAfterSubmit: true,
    questionIds: [],
    autoRules: [{ chapter: '', difficulty: 'mixed', count: 5 }]
  };

  const [form, setForm] = useState(emptyForm);
  const [poolQuestions, setPoolQuestions] = useState([]);
  const [poolLoading, setPoolLoading] = useState(false);
  const [poolSearch, setPoolSearch] = useState('');

  async function loadTests() {
    setLoading(true);
    setError('');
    try {
      const data = await request('/admin/mock-tests', { headers: adminHeaders });
      setTests(data.tests || []);
    } catch (err) {
      setError(err.message || 'Could not load mock tests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTests();
  }, []);

  async function loadCandidatePool(cls, subj, olymp) {
    if (!cls || !subj) { setPoolQuestions([]); return; }
    setPoolLoading(true);
    try {
      const params = new URLSearchParams({
        class: String(cls),
        subject: subj.trim(),
        status: 'published',
        limit: '500'
      });
      if (olymp) params.set('olympiad', olymp);
      const data = await request(`/admin/questions?${params.toString()}`, { headers: adminHeaders });
      // If olympiad filter returned empty, also allow general questions in that class/subject
      if ((!data.questions || !data.questions.length) && olymp) {
        const fallbackParams = new URLSearchParams({ class: String(cls), subject: subj.trim(), status: 'published', limit: '500' });
        const fallback = await request(`/admin/questions?${fallbackParams.toString()}`, { headers: adminHeaders });
        setPoolQuestions(fallback.questions || []);
      } else {
        setPoolQuestions(data.questions || []);
      }
    } catch {
      setPoolQuestions([]);
    } finally {
      setPoolLoading(false);
    }
  }

  function startNewTest() {
    setEditingTestId('');
    setForm(emptyForm);
    setShowBuilder(true);
    loadCandidatePool(emptyForm.classNumber, emptyForm.subject, emptyForm.olympiad);
  }

  async function startEditTest(test) {
    setBusy(true); setError('');
    try {
      const data = await request(`/admin/mock-tests/${encodeURIComponent(test.testId)}`, { headers: adminHeaders });
      const full = data.test;
      setEditingTestId(full.testId);
      setForm({
        testName: full.testName,
        classNumber: full.classNumber,
        olympiad: full.olympiad || '',
        subject: full.subject,
        chapter: full.chapter || '',
        creationMode: full.creationMode || 'manual',
        questionCount: full.questionCount || 5,
        durationMinutes: full.durationMinutes || 15,
        marksPerQuestion: full.marksPerQuestion ?? '',
        negativeMarks: full.negativeMarks ?? 0,
        difficulty: full.difficulty || 'mixed',
        accessType: full.accessType || 'free',
        publishedStatus: full.publishedStatus ? 'published' : 'draft',
        instructions: full.instructions || '',
        randomizeQuestions: Boolean(full.randomizeQuestions),
        randomizeOptions: Boolean(full.randomizeOptions),
        autoSubmit: full.autoSubmit !== false,
        showExplanationAfterSubmit: full.showExplanationAfterSubmit !== false,
        questionIds: (full.questions || []).map(q => q.questionId),
        autoRules: [{ chapter: full.chapter || '', difficulty: full.difficulty || 'mixed', count: full.questionCount || 5 }]
      });
      setShowBuilder(true);
      await loadCandidatePool(full.classNumber, full.subject, '');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function runAutoSelect() {
    setBusy(true); setError(''); setNotice('');
    try {
      const res = await request('/admin/mock-tests/auto-select', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          classNumber: form.classNumber,
          olympiad: form.olympiad,
          subject: form.subject,
          chapter: form.chapter,
          difficulty: form.difficulty,
          rules: form.autoRules
        })
      });
      const picked = res.questions || [];
      const ids = picked.map(q => q.questionId);
      setForm(prev => ({
        ...prev,
        questionIds: ids,
        questionCount: ids.length
      }));
      if (picked.length) {
        setNotice(`Auto-selected ${picked.length} unique published questions matching your rules.`);
      } else {
        setError('No published questions matched those class/subject/chapter/difficulty rules.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function toggleQuestionId(qId) {
    setForm(prev => {
      const exists = prev.questionIds.includes(qId);
      const nextIds = exists ? prev.questionIds.filter(id => id !== qId) : [...prev.questionIds, qId];
      return { ...prev, questionIds: nextIds, questionCount: nextIds.length };
    });
  }

  async function saveTest(publishOverride) {
    setBusy(true); setError(''); setNotice('');
    try {
      const payload = {
        ...form,
        publishedStatus: publishOverride || form.publishedStatus
      };
      if (editingTestId) {
        await request(`/admin/mock-tests/${encodeURIComponent(editingTestId)}`, {
          method: 'PUT',
          headers: adminHeaders,
          body: JSON.stringify(payload)
        });
        setNotice(`Updated Mock Test "${form.testName}".`);
      } else {
        await request('/admin/mock-tests', {
          method: 'POST',
          headers: adminHeaders,
          body: JSON.stringify(payload)
        });
        setNotice(`Created Mock Test "${form.testName}".`);
      }
      setShowBuilder(false);
      await loadTests();
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Could not save mock test.');
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(test) {
    setBusy(true); setError(''); setNotice('');
    try {
      const nextStatus = test.publishedStatus ? 'draft' : 'published';
      await request(`/admin/mock-tests/${encodeURIComponent(test.testId)}`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({ publishedStatus: nextStatus })
      });
      setNotice(`Mock Test "${test.testName}" is now ${nextStatus}.`);
      await loadTests();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTest(test) {
    if (!window.confirm(`Delete Mock Test "${test.testName}"?`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/admin/mock-tests/${encodeURIComponent(test.testId)}`, {
        method: 'DELETE',
        headers: adminHeaders
      });
      setNotice(`Deleted Mock Test "${test.testName}".`);
      await loadTests();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const applicableOlympiads = (catalog?.olympiads || []).filter(o => o.activeStatus && o.applicableClasses.includes(Number(form.classNumber)));
  const selectedQuestionObjects = poolQuestions.filter(q => form.questionIds.includes(q.questionId));
  const computedTotalMarks = (selectedQuestionObjects.length ? selectedQuestionObjects : form.questionIds).reduce((sum, item) => {
    const qMarks = form.marksPerQuestion !== '' && Number(form.marksPerQuestion) > 0
      ? Number(form.marksPerQuestion)
      : Number(item?.marks || 1);
    return sum + qMarks;
  }, 0);

  const visiblePool = poolQuestions.filter(q => {
    if (!poolSearch.trim()) return true;
    const ql = poolSearch.trim().toLowerCase();
    return q.questionText.toLowerCase().includes(ql) || q.chapter.toLowerCase().includes(ql) || q.questionId.toLowerCase().includes(ql);
  });

  return (
    <div className="admin-pane-stack">
      <div className="admin-section-toolbar">
        <div>
          <h2>Mock Test Builder &amp; Exam Patterns ({tests.length})</h2>
          <p className="muted small">Configure Manual or Automatic question selection, duration, negative marking, randomization, and access tier.</p>
        </div>
        {canWrite && (
          <button type="button" className="primary" onClick={startNewTest}>+ Create New Mock Test</button>
        )}
      </div>

      {notice && <div className="notice-banner">{notice}</div>}
      {error && <div className="error">{error}</div>}

      {showBuilder && (
        <div className="admin-builder-card">
          <div className="modal-head">
            <div>
              <div className="eyebrow">MOCK TEST CONFIGURATION</div>
              <h3>{editingTestId ? `Editing ${form.testName}` : 'Build New Olympiad Mock Test'}</h3>
            </div>
            <button type="button" className="secondary" onClick={() => setShowBuilder(false)}>Close Builder</button>
          </div>

          <div className="admin-form-grid-4">
            <label>Test Name *<input value={form.testName} onChange={e => setForm(f => ({ ...f, testName: e.target.value }))} placeholder="Class 5 NSO Mock Set 1" required /></label>
            <label>Class (1–12)
              <select
                value={form.classNumber}
                onChange={e => {
                  const cls = Number(e.target.value);
                  setForm(f => ({ ...f, classNumber: cls, questionIds: [] }));
                  loadCandidatePool(cls, form.subject, '');
                }}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(c => <option key={c} value={c}>Class {c}</option>)}
              </select>
            </label>
            <label>Olympiad Category
              <select
                value={form.olympiad}
                onChange={e => {
                  const code = e.target.value;
                  const match = applicableOlympiads.find(o => o.code === code);
                  setForm(f => ({
                    ...f,
                    olympiad: code,
                    durationMinutes: match ? match.defaultDurationMinutes : f.durationMinutes,
                    negativeMarks: match ? match.defaultNegativeMarks : f.negativeMarks
                  }));
                }}
              >
                <option value="">General / Non-Olympiad</option>
                {applicableOlympiads.map(o => <option key={o.code} value={o.code}>{o.code} — {o.name}</option>)}
              </select>
            </label>
            <label>Subject *
              <div className="admin-inline-input">
                <input
                  value={form.subject}
                  onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  placeholder="Science"
                />
                <button type="button" className="secondary" onClick={() => loadCandidatePool(form.classNumber, form.subject, '')}>Load Pool</button>
              </div>
            </label>
          </div>

          <div className="admin-form-grid-4">
            <label>Chapters (optional)<input value={form.chapter} onChange={e => setForm(f => ({ ...f, chapter: e.target.value }))} placeholder="All chapters" /></label>
            <label>Duration (minutes)<input type="number" min="1" value={form.durationMinutes} onChange={e => setForm(f => ({ ...f, durationMinutes: Number(e.target.value) }))} /></label>
            <label>Marks / Question (blank = per-Q)<input type="number" step="0.25" min="0.25" value={form.marksPerQuestion} onChange={e => setForm(f => ({ ...f, marksPerQuestion: e.target.value }))} placeholder="Use Question Marks" /></label>
            <label>Negative Marks / Wrong<input type="number" step="0.25" min="0" value={form.negativeMarks} onChange={e => setForm(f => ({ ...f, negativeMarks: Number(e.target.value) }))} /></label>
          </div>

          <div className="admin-form-grid-3">
            <label>Difficulty
              <select value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))}>
                <option value="mixed">Mixed</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <label>Access Tier
              <select value={form.accessType} onChange={e => setForm(f => ({ ...f, accessType: e.target.value }))}>
                <option value="free">Free Plan Access</option>
                <option value="premium">Premium Plan Only</option>
              </select>
            </label>
            <label>Creation Mode
              <select value={form.creationMode} onChange={e => setForm(f => ({ ...f, creationMode: e.target.value }))}>
                <option value="manual">Manual Mode (Pick Individual Questions)</option>
                <option value="automatic">Automatic Mode (By Chapter &amp; Difficulty)</option>
              </select>
            </label>
          </div>

          <div className="admin-pattern-checks">
            <label className="checkbox-row"><input type="checkbox" checked={form.randomizeQuestions} onChange={e => setForm(f => ({ ...f, randomizeQuestions: e.target.checked }))} /><span>Random Question Order</span></label>
            <label className="checkbox-row"><input type="checkbox" checked={form.randomizeOptions} onChange={e => setForm(f => ({ ...f, randomizeOptions: e.target.checked }))} /><span>Random Option Order</span></label>
            <label className="checkbox-row"><input type="checkbox" checked={form.autoSubmit} onChange={e => setForm(f => ({ ...f, autoSubmit: e.target.checked }))} /><span>Auto Submit on Timer Expiry</span></label>
            <label className="checkbox-row"><input type="checkbox" checked={form.showExplanationAfterSubmit} onChange={e => setForm(f => ({ ...f, showExplanationAfterSubmit: e.target.checked }))} /><span>Show Explanation After Submission</span></label>
          </div>

          <label>Test Instructions
            <textarea rows={2} value={form.instructions} onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))} />
          </label>

          {form.creationMode === 'automatic' ? (
            <div className="admin-auto-rules-box">
              <div className="admin-auto-head">
                <strong>Automatic Selection Rules (Unique Questions)</strong>
                <div className="admin-toolbar-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setForm(f => ({ ...f, autoRules: [...f.autoRules, { chapter: '', difficulty: 'mixed', count: 5 }] }))}
                  >
                    + Add Rule
                  </button>
                  <button type="button" className="primary" disabled={busy} onClick={runAutoSelect}>
                    ⚡ Auto-Pick Questions
                  </button>
                </div>
              </div>
              {form.autoRules.map((rule, idx) => (
                <div key={idx} className="admin-auto-rule-row">
                  <input
                    value={rule.chapter}
                    placeholder="Chapter filter (blank = any)"
                    onChange={e => setForm(f => ({ ...f, autoRules: f.autoRules.map((r, i) => (i === idx ? { ...r, chapter: e.target.value } : r)) }))}
                  />
                  <select
                    value={rule.difficulty}
                    onChange={e => setForm(f => ({ ...f, autoRules: f.autoRules.map((r, i) => (i === idx ? { ...r, difficulty: e.target.value } : r)) }))}
                  >
                    <option value="mixed">Any Difficulty</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={rule.count}
                    onChange={e => setForm(f => ({ ...f, autoRules: f.autoRules.map((r, i) => (i === idx ? { ...r, count: Number(e.target.value) } : r)) }))}
                  />
                  {form.autoRules.length > 1 && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setForm(f => ({ ...f, autoRules: f.autoRules.filter((_, i) => i !== idx) }))}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : null}

          <div className="admin-pool-picker">
            <div className="admin-pool-head">
              <strong>
                Selected Questions: {form.questionIds.length} · Calculated Total Marks: {Number(computedTotalMarks.toFixed(2))}
              </strong>
              <input
                value={poolSearch}
                onChange={e => setPoolSearch(e.target.value)}
                placeholder="Filter question pool by text or chapter…"
              />
            </div>
            {poolLoading ? (
              <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading published questions for Class {form.classNumber} {form.subject}…</span></div>
            ) : (
              <div className="admin-pool-list">
                {visiblePool.length === 0 ? (
                  <p className="muted small">No published questions found for Class {form.classNumber} · {form.subject}. Add published questions first.</p>
                ) : visiblePool.map(q => {
                  const checked = form.questionIds.includes(q.questionId);
                  return (
                    <label key={q.questionId} className={`admin-pool-item ${checked ? 'is-selected' : ''}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleQuestionId(q.questionId)} />
                      <div>
                        <strong>{q.questionText}</strong>
                        <small>{q.olympiad || 'General'} · {q.chapter || 'No chapter'} · {q.difficulty} · +{q.marks} marks</small>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary" onClick={() => setPreviewTest({ ...form, totalMarks: computedTotalMarks, questionCount: form.questionIds.length })}>
              👁 Preview Test
            </button>
            <button type="button" className="secondary" disabled={busy} onClick={() => saveTest('draft')}>
              Save as Draft
            </button>
            <button type="button" className="primary" disabled={busy} onClick={() => saveTest('published')}>
              {editingTestId ? 'Save & Publish Test' : 'Publish Mock Test'}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading Mock Tests…</span></div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Mock Test</th>
                <th>Class / Olympiad / Subject</th>
                <th>Exam Pattern</th>
                <th>Access</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tests.map(test => (
                <tr key={test.testId}>
                  <td>
                    <strong>{test.testName}</strong>
                    <div className="muted small mono">{test.testId} · Mode: {test.creationMode}</div>
                  </td>
                  <td>Class {test.classNumber} · {test.olympiad || 'General'} · <strong>{test.subject}</strong></td>
                  <td className="small">
                    <div>{test.questionCount} Q · {test.totalMarks} M · {test.durationMinutes}m</div>
                    <div className="muted">
                      Neg: {test.negativeMarks || 0} · {test.randomizeQuestions ? 'Rand Q' : 'Fixed Q'} · {test.randomizeOptions ? 'Rand Opt' : 'Fixed Opt'}
                    </div>
                  </td>
                  <td><span className={`access-badge ${test.accessType}`}>{test.accessType}</span></td>
                  <td><span className={`status-pill ${test.publishedStatus ? 'status-captured' : 'status-pending'}`}>{test.publishedStatus ? 'published' : 'draft'}</span></td>
                  <td className="admin-cell-actions">
                    {canWrite && (
                      <>
                        <button type="button" className="secondary" onClick={() => startEditTest(test)}>Edit</button>
                        <button type="button" className="secondary" disabled={busy} onClick={() => togglePublish(test)}>
                          {test.publishedStatus ? 'Unpublish' : 'Publish'}
                        </button>
                        <button type="button" className="secondary" disabled={busy} onClick={() => handleDeleteTest(test)}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {previewTest && createPortal(
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPreviewTest(null)}>
          <div className="modal-card modal-wide" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">TEST PREVIEW</div>
                <h2>{previewTest.testName || 'Untitled Mock Test'}</h2>
              </div>
              <button type="button" className="icon-close-btn" onClick={() => setPreviewTest(null)}>×</button>
            </div>
            <div className="membership-metrics">
              <div className="membership-metric"><span>Class</span><strong>Class {previewTest.classNumber}</strong></div>
              <div className="membership-metric"><span>Olympiad</span><strong>{previewTest.olympiad || 'General'}</strong></div>
              <div className="membership-metric"><span>Questions</span><strong>{previewTest.questionCount}</strong></div>
              <div className="membership-metric"><span>Duration</span><strong>{previewTest.durationMinutes} mins</strong></div>
              <div className="membership-metric"><span>Total Marks</span><strong>{previewTest.totalMarks}</strong></div>
              <div className="membership-metric"><span>Negative</span><strong>-{previewTest.negativeMarks}</strong></div>
            </div>
            <div className="note">{previewTest.instructions}</div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

function StudentsResultsTab({ apiBase, request, adminHeaders, catalog, presetFilter = null }) {
  const [results, setResults] = useState([]);
  const [users, setUsers] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentTier, setStudentTier] = useState('all');
  const [showAllStudents, setShowAllStudents] = useState(false);

  const [filters, setFilters] = useState({
    q: presetFilter?.q || '',
    classNumber: '',
    olympiad: '',
    subject: '',
    testId: '',
    date: '',
    subscriptionStatus: presetFilter?.subscriptionStatus || 'all'
  });

  useEffect(() => {
    if (!presetFilter?.seq) return;
    setFilters(f => ({
      ...f,
      q: presetFilter.q ?? '',
      subscriptionStatus: presetFilter.subscriptionStatus || 'all'
    }));
    setStudentSearch(presetFilter.q ?? '');
    setStudentTier(presetFilter.studentTier || 'all');
  }, [presetFilter?.seq]);

  async function loadData(overrideFilters = null) {
    const active = overrideFilters || filters;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (active.q.trim()) params.set('q', active.q.trim());
      if (active.classNumber) params.set('class', active.classNumber);
      if (active.olympiad) params.set('olympiad', active.olympiad);
      if (active.subject) params.set('subject', active.subject);
      if (active.testId) params.set('testId', active.testId);
      if (active.date) params.set('date', active.date);
      if (active.subscriptionStatus) params.set('subscriptionStatus', active.subscriptionStatus);

      const [resData, usersData, testsData] = await Promise.all([
        request(`/admin/results?${params.toString()}`, { headers: adminHeaders }),
        request(`/admin/users?q=${encodeURIComponent(active.q.trim())}`, { headers: adminHeaders }),
        request('/admin/mock-tests', { headers: adminHeaders })
      ]);
      setResults(resData.results || []);
      setUsers(usersData.users || []);
      setTests(testsData.tests || []);
    } catch (err) {
      setError(err.message || 'Could not load students & results.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [filters.classNumber, filters.olympiad, filters.subject, filters.testId, filters.date, filters.subscriptionStatus, presetFilter?.seq]);

  const hasActiveResultFilters = Boolean(
    filters.q.trim() || filters.classNumber || filters.olympiad || filters.subject ||
    filters.testId || filters.date || filters.subscriptionStatus !== 'all'
  );

  function resetResultFilters() {
    const cleared = {
      q: '',
      classNumber: '',
      olympiad: '',
      subject: '',
      testId: '',
      date: '',
      subscriptionStatus: 'all'
    };
    setFilters(cleared);
    loadData(cleared);
  }

  const filteredUsers = users.filter(u => {
    if (studentTier === 'premium' && !u.subscription?.isPremium) return false;
    if (studentTier === 'free' && u.subscription?.isPremium) return false;
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    const hay = `${u.name || ''} ${u.email || ''} ${u.mobile || ''} ${u.userId || ''}`.toLowerCase();
    return hay.includes(q);
  });
  const visibleUsers = showAllStudents ? filteredUsers : filteredUsers.slice(0, 25);

  async function openStudentProfile(userId) {
    if (!userId) return;
    setError('');
    try {
      const data = await request(`/admin/students/${encodeURIComponent(userId)}`, { headers: adminHeaders });
      setSelectedProfile(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function exportResults(format) {
    setError('');
    try {
      const params = new URLSearchParams({ format });
      if (filters.q.trim()) params.set('q', filters.q.trim());
      if (filters.classNumber) params.set('class', filters.classNumber);
      if (filters.olympiad) params.set('olympiad', filters.olympiad);
      if (filters.subject) params.set('subject', filters.subject);
      if (filters.testId) params.set('testId', filters.testId);
      if (filters.date) params.set('date', filters.date);
      if (filters.subscriptionStatus) params.set('subscriptionStatus', filters.subscriptionStatus);
      await downloadWithAdminAuth(
        `${apiBase}/admin/results/export?${params.toString()}`,
        adminHeaders,
        `olympiq-results.${format}`
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="admin-pane-stack">
      <div className="admin-section-toolbar">
        <div>
          <h2>Students &amp; Exam Results</h2>
          <p className="muted small">Inspect student profiles, subscription status, payments, exam attempts, and export filtered reports.</p>
        </div>
        <div className="admin-toolbar-actions">
          <button type="button" className="secondary" onClick={() => exportResults('xlsx')}>⤓ Export Results Excel</button>
          <button type="button" className="secondary" onClick={() => exportResults('csv')}>⤓ Export Results CSV</button>
        </div>
      </div>

      <div className="admin-filters-bar">
        <input
          value={filters.q}
          onChange={e => setFilters(f => ({ ...f, q: e.target.value }))}
          onKeyDown={e => { if (e.key === 'Enter') loadData(); }}
          placeholder="Search student name, email, or ID…"
        />
        <select value={filters.classNumber} onChange={e => setFilters(f => ({ ...f, classNumber: e.target.value }))}>
          <option value="">All Classes</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map(c => <option key={c} value={c}>Class {c}</option>)}
        </select>
        <select value={filters.olympiad} onChange={e => setFilters(f => ({ ...f, olympiad: e.target.value }))}>
          <option value="">All Olympiads</option>
          {(catalog?.olympiads || []).map(o => <option key={o.code} value={o.code}>{o.code}</option>)}
        </select>
        <select value={filters.subject} onChange={e => setFilters(f => ({ ...f, subject: e.target.value }))}>
          <option value="">All Subjects</option>
          {(catalog?.subjects || []).map(s => <option key={s.subjectId} value={s.name}>{s.name}</option>)}
        </select>
        <select value={filters.testId} onChange={e => setFilters(f => ({ ...f, testId: e.target.value }))}>
          <option value="">All Tests</option>
          {tests.map(t => <option key={t.testId} value={t.testId}>{t.testName}</option>)}
        </select>
        <input type="date" value={filters.date} onChange={e => setFilters(f => ({ ...f, date: e.target.value }))} />
        <select value={filters.subscriptionStatus} onChange={e => setFilters(f => ({ ...f, subscriptionStatus: e.target.value }))}>
          <option value="all">All Subscriptions</option>
          <option value="premium">Premium Active</option>
          <option value="free">Free</option>
          <option value="expired">Expired</option>
          <option value="guest">Guest</option>
        </select>
        <button type="button" className="secondary" onClick={() => loadData()}>Apply</button>
        {hasActiveResultFilters && (
          <button type="button" className="secondary" onClick={resetResultFilters}>Clear</button>
        )}
      </div>

      {error && <div className="error">{error}</div>}

      <div className="admin-pane-grid">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Exam &amp; Class</th>
                <th>Score</th>
                <th>Subscription</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="muted">Loading results…</td></tr>
              ) : results.length === 0 ? (
                <tr><td colSpan={5} className="muted">No matching exam results.</td></tr>
              ) : results.map(r => (
                <tr key={r.attemptId}>
                  <td>
                    {r.userId ? (
                      <button type="button" className="footer-admin-link" onClick={() => openStudentProfile(r.userId)}>
                        <strong>{r.studentName}</strong>
                      </button>
                    ) : (
                      <strong>{r.studentName} (Guest)</strong>
                    )}
                    <div className="muted small">{r.studentEmail || 'Guest attempt'}</div>
                  </td>
                  <td>
                    <strong>{r.examName}</strong>
                    <div className="muted small">Class {r.classNumber} · {r.olympiad || 'General'} · {r.subject}</div>
                  </td>
                  <td>
                    <strong>{r.marksObtained}/{r.totalMarks} ({r.percentage}%)</strong>
                    <div className="muted small">C:{r.correct} W:{r.wrong} U:{r.unattempted}</div>
                  </td>
                  <td><span className={`status-pill ${r.subscriptionStatus === 'premium' ? 'status-captured' : 'status-created'}`}>{r.subscriptionStatus}</span></td>
                  <td className="small">{formatDateTime(r.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="admin-side-form">
          <div className="admin-table-head-bar">
            <h3>Registered Students ({filteredUsers.length}{filteredUsers.length !== users.length ? ` of ${users.length}` : ''})</h3>
          </div>
          <div className="admin-mini-filters">
            <input
              type="search"
              value={studentSearch}
              onChange={e => setStudentSearch(e.target.value)}
              placeholder="Filter students by name, email, mobile…"
            />
            <select value={studentTier} onChange={e => setStudentTier(e.target.value)}>
              <option value="all">All Tiers</option>
              <option value="premium">Premium Only</option>
              <option value="free">Free Only</option>
            </select>
          </div>
          <div className="admin-students-mini">
            {visibleUsers.length === 0 ? (
              <p className="muted small" style={{ margin: '6px 0' }}>No matching students found.</p>
            ) : visibleUsers.map(u => (
              <button key={u.userId} type="button" className="admin-student-row-btn" onClick={() => openStudentProfile(u.userId)}>
                <div>
                  <strong>{u.name}</strong>
                  <small>{u.email}</small>
                </div>
                <span className={`status-pill ${u.subscription?.isPremium ? 'status-captured' : 'status-created'}`}>
                  {u.subscription?.isPremium ? 'Premium' : u.subscription?.status || 'free'}
                </span>
              </button>
            ))}
          </div>
          {filteredUsers.length > 25 && (
            <button type="button" className="secondary" onClick={() => setShowAllStudents(s => !s)}>
              {showAllStudents ? 'Show Top 25' : `Show All (${filteredUsers.length})`}
            </button>
          )}
        </div>
      </div>

      {selectedProfile && createPortal(
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedProfile(null)}>
          <div className="modal-card modal-wide" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">STUDENT PROFILE</div>
                <h2>{selectedProfile.student.name}</h2>
              </div>
              <button type="button" className="icon-close-btn" onClick={() => setSelectedProfile(null)}>×</button>
            </div>
            <div className="membership-metrics">
              <div className="membership-metric"><span>Email</span><strong>{selectedProfile.student.email}</strong></div>
              <div className="membership-metric"><span>Mobile</span><strong>{selectedProfile.student.mobile || '—'}</strong></div>
              <div className="membership-metric"><span>Plan</span><strong>{selectedProfile.subscription.planName}</strong></div>
              <div className="membership-metric"><span>Status</span><strong>{selectedProfile.subscription.isPremium ? 'Premium Active' : selectedProfile.subscription.status}</strong></div>
              <div className="membership-metric"><span>Expiry</span><strong>{selectedProfile.subscription.expiryDate ? formatShortDate(selectedProfile.subscription.expiryDate) : '—'}</strong></div>
              <div className="membership-metric"><span>Attempts</span><strong>{selectedProfile.results.length}</strong></div>
            </div>
            <h3>Exam Attempts</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Exam</th><th>Score</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {selectedProfile.results.length === 0 ? (
                    <tr><td colSpan={4} className="muted">No exam attempts recorded yet.</td></tr>
                  ) : selectedProfile.results.map(item => (
                    <tr key={item.attemptId}>
                      <td>{item.examName} (Class {item.classNumber})</td>
                      <td>{item.marksObtained}/{item.totalMarks} ({item.percentage}%)</td>
                      <td>{item.performanceLabel}</td>
                      <td>{formatDateTime(item.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Payment History</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Order</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {selectedProfile.payments.length === 0 ? (
                    <tr><td colSpan={4} className="muted">No payment records.</td></tr>
                  ) : selectedProfile.payments.map(p => (
                    <tr key={p.paymentId}>
                      <td className="mono small">{p.providerOrderId}</td>
                      <td>₹{p.amountInr}</td>
                      <td><span className={`status-pill status-${p.paymentStatus}`}>{p.paymentStatus}</span></td>
                      <td>{formatDateTime(p.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export function AdminPortal({ apiBase, request, theme, onToggleTheme, onBack, initialTab = 'dashboard', onCatalogUpdated }) {
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem('examly_admin_token') || '');
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem('examly_admin_key') || '');
  const [adminPrincipal, setAdminPrincipal] = useState(null);
  const [loginMode, setLoginMode] = useState('key'); // key | account
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [checking, setChecking] = useState(Boolean(adminToken || adminKey));

  const [tab, setTab] = useState(initialTab);
  const [dashboard, setDashboard] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [rolesData, setRolesData] = useState({ roles: [], accounts: [] });
  const [accountForm, setAccountForm] = useState({ name: '', email: '', password: '', roleId: 'role-content-manager' });
  const [roleNotice, setRoleNotice] = useState('');
  const [roleError, setRoleError] = useState('');
  const [regTierFilter, setRegTierFilter] = useState('all');
  const [subTypeFilter, setSubTypeFilter] = useState('all');
  const [subClassFilter, setSubClassFilter] = useState('all');
  const [studentPreset, setStudentPreset] = useState(null);

  function openStudentsWithFilter({ q = '', subscriptionStatus = 'all', studentTier = 'all' } = {}) {
    if (!hasPerm('results:read')) return;
    setStudentPreset({ q, subscriptionStatus, studentTier, seq: Date.now() });
    setTab('students');
  }

  const adminHeaders = {
    ...(adminToken ? { 'x-admin-token': adminToken } : {}),
    ...(adminKey ? { 'x-admin-key': adminKey } : {})
  };

  function hasPerm(perm) {
    if (!adminPrincipal) return false;
    return adminPrincipal.permissions.includes('*') || adminPrincipal.permissions.includes(perm);
  }

  async function verifySession(headersOverride = adminHeaders) {
    setChecking(true);
    setLoginError('');
    try {
      const authData = await request('/admin/auth/me', { headers: headersOverride });
      setAdminPrincipal(authData.admin);
      const [dash, cat] = await Promise.all([
        request('/admin/dashboard', { headers: headersOverride }).catch(() => null),
        request('/admin/catalog', { headers: headersOverride }).catch(() => null)
      ]);
      setDashboard(dash);
      setCatalog(cat);
      if (authData.admin.permissions.includes('*')) {
        const roles = await request('/admin/roles', { headers: headersOverride }).catch(() => ({ roles: [], accounts: [] }));
        setRolesData(roles);
      }
    } catch (err) {
      setAdminPrincipal(null);
      if (headersOverride['x-admin-token'] || headersOverride['x-admin-key']) {
        setLoginError(err.message || 'Invalid administrator session.');
      }
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (adminToken || adminKey) {
      verifySession();
    } else {
      setChecking(false);
    }
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setChecking(true);
    setLoginError('');
    try {
      const payload = loginMode === 'key'
        ? { adminKey }
        : { email: loginEmail, password: loginPassword };
      const data = await request('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setAdminToken(data.token);
      sessionStorage.setItem('examly_admin_token', data.token);
      if (loginMode === 'key') sessionStorage.setItem('examly_admin_key', adminKey);
      else {
        setAdminKey('');
        sessionStorage.removeItem('examly_admin_key');
      }
      await verifySession({ 'x-admin-token': data.token, ...(loginMode === 'key' ? { 'x-admin-key': adminKey } : {}) });
    } catch (err) {
      setLoginError(err.message || 'Administrator sign in failed.');
      setChecking(false);
    }
  }

  async function adminLogout() {
    if (adminToken) {
      request('/admin/auth/logout', { method: 'POST', headers: adminHeaders }).catch(() => {});
    }
    sessionStorage.removeItem('examly_admin_token');
    sessionStorage.removeItem('examly_admin_key');
    setAdminToken('');
    setAdminKey('');
    setAdminPrincipal(null);
  }

  async function refreshAll() {
    await verifySession();
    onCatalogUpdated?.();
  }

  async function createRoleAccount(e) {
    e.preventDefault();
    setRoleError(''); setRoleNotice('');
    try {
      const res = await request('/admin/accounts', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify(accountForm)
      });
      setRolesData(prev => ({ ...prev, accounts: res.accounts || [] }));
      setAccountForm({ name: '', email: '', password: '', roleId: 'role-content-manager' });
      setRoleNotice('Administrator role account created and audit-logged.');
    } catch (err) {
      setRoleError(err.message);
    }
  }

  const tabs = [
    ['dashboard', 'Overview Dashboard', 'dashboard:read'],
    ['questions', 'Question Bank', 'questions:read'],
    ['catalog', 'Classes & Olympiads', 'catalog:read'],
    ['lessons', 'Interactive Lessons', 'catalog:read'],
    ['tests', 'Mock Test Builder', 'tests:read'],
    ['students', 'Students & Results', 'results:read'],
    ['roles', 'Roles & Audit', '*']
  ].filter(([, , perm]) => hasPerm(perm));

  return (
    <main className="app-shell admin-portal-shell">
      <header className="topbar">
        <div className="admin-portal-brand">
          <button type="button" className="secondary" onClick={onBack}>← Exit Admin</button>
          <div>
            <strong>OlympIQ Admin</strong>
            {adminPrincipal && <span className="status-pill status-captured">{adminPrincipal.roleName}</span>}
          </div>
        </div>
        <div className="user-area">
          <button type="button" className="theme-toggle" onClick={onToggleTheme}>
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
          {adminPrincipal && (
            <button type="button" className="logout" onClick={adminLogout}>Admin Sign Out</button>
          )}
        </div>
      </header>

      {!adminPrincipal ? (
        <section className="content admin-login-card">
          <div className="eyebrow">SERVER-VERIFIED ADMIN AUTHENTICATION</div>
          <h1>OlympIQ Admin Console</h1>
          <p className="muted">Sign in with the server `ADMIN_KEY` or an administrator role account (`super_admin`, `content_manager`, `test_coordinator`).</p>

          <div className="admin-tabs">
            <button type="button" className={`admin-tab ${loginMode === 'key' ? 'active' : ''}`} onClick={() => setLoginMode('key')}>Root Admin Key</button>
            <button type="button" className={`admin-tab ${loginMode === 'account' ? 'active' : ''}`} onClick={() => setLoginMode('account')}>Role Account Login</button>
          </div>

          <form className="admin-key-form" onSubmit={handleLogin}>
            {loginMode === 'key' ? (
              <label>
                Administrator Passcode (`ADMIN_KEY`)
                <input type="password" value={adminKey} onChange={e => setAdminKey(e.target.value)} placeholder="Enter server ADMIN_KEY" required />
              </label>
            ) : (
              <>
                <label>Admin Email<input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} required /></label>
                <label>Password<input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} required /></label>
              </>
            )}
            {loginError && <div className="error">{loginError}</div>}
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={onBack}>Cancel</button>
              <button type="submit" className="primary" disabled={checking}>{checking ? 'Verifying…' : 'Sign In to Admin'}</button>
            </div>
          </form>
          <PortalFooter embedded onNavigate={() => onBack?.()} />
        </section>
      ) : (
        <section className="content admin-portal-content">
          <nav className="admin-tabs" aria-label="Admin sections">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`admin-tab ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          {tab === 'dashboard' && !dashboard && (
            <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading Admin Dashboard overview…</span></div>
          )}

          {tab === 'dashboard' && dashboard && (
            <div className="admin-pane-stack">
              <div className="admin-dashboard-kpis">
                <button type="button" className="admin-dash-kpi is-clickable" onClick={() => openStudentsWithFilter()}>
                  <span>Registered Students</span><strong>{dashboard.kpis.totalRegisteredStudents}</strong>
                </button>
                <button type="button" className="admin-dash-kpi accent is-clickable" onClick={() => openStudentsWithFilter({ subscriptionStatus: 'premium', studentTier: 'premium' })}>
                  <span>Active Subscribers</span><strong>{dashboard.kpis.totalActiveSubscribers}</strong>
                </button>
                <button type="button" className="admin-dash-kpi is-clickable" onClick={() => openStudentsWithFilter({ subscriptionStatus: 'free', studentTier: 'free' })}>
                  <span>Free Users</span><strong>{dashboard.kpis.totalFreeUsers}</strong>
                </button>
                <button type="button" className="admin-dash-kpi is-clickable" onClick={() => hasPerm('tests:read') && setTab('tests')}>
                  <span>Total Mock Tests</span><strong>{dashboard.kpis.totalMockTests}</strong><small>{dashboard.kpis.publishedMockTests} published</small>
                </button>
                <button type="button" className="admin-dash-kpi is-clickable" onClick={() => hasPerm('questions:read') && setTab('questions')}>
                  <span>Total Questions</span><strong>{dashboard.kpis.totalQuestions}</strong>
                </button>
                <button type="button" className="admin-dash-kpi is-clickable" onClick={() => openStudentsWithFilter()}>
                  <span>Total Attempts</span><strong>{dashboard.kpis.totalExamAttempts}</strong>
                </button>
                <button type="button" className="admin-dash-kpi is-clickable" onClick={() => openStudentsWithFilter()}>
                  <span>Today&apos;s Attempts</span><strong>{dashboard.kpis.todaysExamAttempts}</strong>
                </button>
                <div className="admin-dash-kpi accent"><span>Verified Payments</span><strong>{dashboard.kpis.totalVerifiedPayments}</strong></div>
                <div className="admin-dash-kpi accent"><span>Monthly Revenue</span><strong>{formatInr(dashboard.kpis.monthlyRevenue)}</strong><small>Total: {formatInr(dashboard.kpis.totalRevenue)}</small></div>
              </div>

              <div className="admin-two-col-forms">
                <div className="admin-chart-card">
                  <h3>Questions by Subject</h3>
                  {dashboard.charts.questionsBySubject.length === 0 ? (
                    <p className="muted small">No questions added yet.</p>
                  ) : dashboard.charts.questionsBySubject.map(item => {
                    const max = Math.max(1, dashboard.charts.questionsBySubject[0]?.count || 1);
                    return (
                      <div key={item.subject} className="admin-bar-row">
                        <span>{item.subject}</span>
                        <div className="admin-bar-track"><span style={{ width: `${Math.round(item.count / max * 100)}%` }} /></div>
                        <strong>{item.count}</strong>
                      </div>
                    );
                  })}
                </div>

                <div className="admin-chart-card">
                  <h3>Attempts &amp; Average Score by Class</h3>
                  {dashboard.charts.attemptsByClass.length === 0 ? (
                    <p className="muted small">No submissions recorded yet.</p>
                  ) : dashboard.charts.attemptsByClass.map(item => (
                    <div key={item.classNumber} className="admin-bar-row">
                      <span>Class {item.classNumber}</span>
                      <div className="admin-bar-track"><span style={{ width: `${Math.min(100, Math.round(item.avgPercentage || 0))}%` }} /></div>
                      <strong>{item.attempts} ({item.avgPercentage || 0}%)</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-two-col-forms">
                {(() => {
                  const filteredRegs = (dashboard.recentRegistrations || []).filter(u => {
                    if (regTierFilter === 'premium') return Boolean(u.isPremium);
                    if (regTierFilter === 'free') return !u.isPremium;
                    return true;
                  });
                  return (
                    <div className="admin-table-wrap">
                      <div className="admin-table-head-bar">
                        <h3>Recent Student Registrations</h3>
                        <div className="admin-head-controls">
                          <select aria-label="Filter recent registrations by tier" value={regTierFilter} onChange={e => setRegTierFilter(e.target.value)}>
                            <option value="all">All Tiers</option>
                            <option value="premium">Premium</option>
                            <option value="free">Free</option>
                          </select>
                          {hasPerm('results:read') && (
                            <button type="button" className="secondary admin-head-link-btn" onClick={() => openStudentsWithFilter({ studentTier: regTierFilter })}>
                              View All →
                            </button>
                          )}
                        </div>
                      </div>
                      <table className="admin-table">
                        <thead><tr><th>Student</th><th>Tier</th><th>Registered</th></tr></thead>
                        <tbody>
                          {filteredRegs.length === 0 ? (
                            <tr><td colSpan={3} className="muted">No matching registrations.</td></tr>
                          ) : filteredRegs.map(u => (
                            <tr key={u.userId}>
                              <td>
                                {hasPerm('results:read') ? (
                                  <button type="button" className="footer-admin-link" onClick={() => openStudentsWithFilter({ q: u.email || u.name })}>
                                    <strong>{u.name}</strong>
                                  </button>
                                ) : (
                                  <strong>{u.name}</strong>
                                )}
                                <div className="muted small">{u.email}</div>
                              </td>
                              <td><span className={`status-pill ${u.isPremium ? 'status-captured' : 'status-created'}`}>{u.isPremium ? 'Premium' : 'Free'}</span></td>
                              <td className="small">{formatDateTime(u.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}

                {(() => {
                  const subClasses = Array.from(new Set(
                    (dashboard.recentSubmissions || []).map(s => Number(s.classNumber)).filter(n => Number.isFinite(n) && n > 0)
                  )).sort((a, b) => a - b);
                  const filteredSubs = (dashboard.recentSubmissions || []).filter(s => {
                    if (subTypeFilter === 'guest' && !s.isGuest) return false;
                    if (subTypeFilter === 'registered' && s.isGuest) return false;
                    if (subClassFilter !== 'all' && String(s.classNumber) !== subClassFilter) return false;
                    return true;
                  });
                  return (
                    <div className="admin-table-wrap">
                      <div className="admin-table-head-bar">
                        <h3>Recent Exam Submissions</h3>
                        <div className="admin-head-controls">
                          <select aria-label="Filter recent submissions by student type" value={subTypeFilter} onChange={e => setSubTypeFilter(e.target.value)}>
                            <option value="all">All Types</option>
                            <option value="registered">Registered</option>
                            <option value="guest">Guest</option>
                          </select>
                          {subClasses.length > 0 && (
                            <select aria-label="Filter recent submissions by class" value={subClassFilter} onChange={e => setSubClassFilter(e.target.value)}>
                              <option value="all">All Classes</option>
                              {subClasses.map(c => <option key={c} value={String(c)}>Class {c}</option>)}
                            </select>
                          )}
                          {hasPerm('results:read') && (
                            <button
                              type="button"
                              className="secondary admin-head-link-btn"
                              onClick={() => openStudentsWithFilter({ subscriptionStatus: subTypeFilter === 'guest' ? 'guest' : 'all' })}
                            >
                              View All →
                            </button>
                          )}
                        </div>
                      </div>
                      <table className="admin-table">
                        <thead><tr><th>Student</th><th>Exam</th><th>Score</th><th>Date</th></tr></thead>
                        <tbody>
                          {filteredSubs.length === 0 ? (
                            <tr><td colSpan={4} className="muted">No matching submissions.</td></tr>
                          ) : filteredSubs.map(s => (
                            <tr key={s.attemptId}>
                              <td>
                                {hasPerm('results:read') && !s.isGuest ? (
                                  <button type="button" className="footer-admin-link" onClick={() => openStudentsWithFilter({ q: s.studentEmail || s.studentName })}>
                                    <strong>{s.studentName}</strong>
                                  </button>
                                ) : (
                                  <><strong>{s.studentName}</strong>{s.isGuest ? ' (Guest)' : ''}</>
                                )}
                              </td>
                              <td>{s.examName} (C{s.classNumber})</td>
                              <td><strong>{s.marksObtained}/{s.totalMarks}</strong> ({s.percentage}%)</td>
                              <td className="small">{formatDateTime(s.submittedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {tab === 'questions' && (
            <AdminQuestionBankTab
              apiBase={apiBase}
              request={request}
              adminHeaders={adminHeaders}
              catalog={catalog}
              canWrite={hasPerm('questions:write')}
              onChanged={refreshAll}
            />
          )}

          {tab === 'catalog' && (
            <AdminCatalogTab
              request={request}
              adminHeaders={adminHeaders}
              catalog={catalog}
              canWrite={hasPerm('catalog:write')}
              onRefresh={refreshAll}
            />
          )}

          {tab === 'lessons' && (
            <AdminInteractiveLessonsTab
              request={request}
              adminHeaders={adminHeaders}
              canWrite={hasPerm('catalog:write')}
            />
          )}

          {tab === 'tests' && (
            <MockTestBuilderTab
              request={request}
              adminHeaders={adminHeaders}
              catalog={catalog}
              canWrite={hasPerm('tests:write')}
              onChanged={refreshAll}
            />
          )}

          {tab === 'students' && (
            <StudentsResultsTab
              apiBase={apiBase}
              request={request}
              adminHeaders={adminHeaders}
              catalog={catalog}
              presetFilter={studentPreset}
            />
          )}

          {tab === 'roles' && hasPerm('*') && (
            <div className="admin-pane-stack">
              <div className="admin-two-col-forms">
                <form className="admin-side-form" onSubmit={createRoleAccount}>
                  <h3>Create Admin Role Account</h3>
                  <label>Full Name<input value={accountForm.name} onChange={e => setAccountForm(a => ({ ...a, name: e.target.value }))} required /></label>
                  <label>Email<input type="email" value={accountForm.email} onChange={e => setAccountForm(a => ({ ...a, email: e.target.value }))} required /></label>
                  <label>Password (min 8 chars)<input type="password" minLength={8} value={accountForm.password} onChange={e => setAccountForm(a => ({ ...a, password: e.target.value }))} required /></label>
                  <label>Role
                    <select value={accountForm.roleId} onChange={e => setAccountForm(a => ({ ...a, roleId: e.target.value }))}>
                      {(rolesData.roles || []).map(r => <option key={r.roleId} value={r.roleId}>{r.roleName} — {r.description}</option>)}
                    </select>
                  </label>
                  {roleNotice && <div className="notice-banner">{roleNotice}</div>}
                  {roleError && <div className="error">{roleError}</div>}
                  <button type="submit" className="primary">Create Admin Account</button>
                </form>

                <div className="admin-table-wrap">
                  <div className="admin-table-head-bar"><h3>Admin Accounts ({rolesData.accounts?.length || 0})</h3></div>
                  <table className="admin-table">
                    <thead><tr><th>Admin</th><th>Role</th><th>Status</th><th>Last Login</th></tr></thead>
                    <tbody>
                      {(rolesData.accounts || []).length === 0 ? (
                        <tr><td colSpan={4} className="muted">Only root ADMIN_KEY configured so far. Create role-scoped Admin accounts on the left.</td></tr>
                      ) : rolesData.accounts.map(acc => (
                        <tr key={acc.adminId}>
                          <td><strong>{acc.name}</strong><div className="muted small">{acc.email}</div></td>
                          <td><span className="status-pill status-created">{acc.roleName}</span></td>
                          <td>
                            <button
                              type="button"
                              className="secondary"
                              onClick={async () => {
                                await request(`/admin/accounts/${encodeURIComponent(acc.adminId)}`, {
                                  method: 'PATCH',
                                  headers: adminHeaders,
                                  body: JSON.stringify({ activeStatus: !acc.activeStatus })
                                });
                                refreshAll();
                              }}
                            >
                              {acc.activeStatus ? 'Active (Disable)' : 'Disabled (Enable)'}
                            </button>
                          </td>
                          <td className="small">{acc.lastLoginAt ? formatDateTime(acc.lastLoginAt) : 'Never'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          <PortalFooter embedded onNavigate={() => onBack?.()} />
        </section>
      )}
    </main>
  );
}
