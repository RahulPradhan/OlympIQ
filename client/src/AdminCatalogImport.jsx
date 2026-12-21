import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const LETTERS = ['A', 'B', 'C', 'D'];
const QUESTION_TYPES = [
  ['single_mcq', 'Single Correct MCQ'],
  ['image_mcq', 'Image-Based MCQ'],
  ['diagram_mcq', 'Diagram-Based MCQ'],
  ['multi_mcq', 'Multiple Correct Answers']
];

export async function downloadWithAdminAuth(url, adminHeaders, filename) {
  const response = await fetch(url, { headers: adminHeaders });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Download failed.');
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function QuestionPreviewPanel({ question }) {
  if (!question) return null;
  const qType = question.questionType || 'single_mcq';
  const ans = String(question.correctAnswer || question.answer || '').toUpperCase();
  const correctList = ans.split(',').map(s => s.trim()).filter(Boolean);
  const options = question.options || {
    A: question.optionA || '',
    B: question.optionB || '',
    C: question.optionC || '',
    D: question.optionD || ''
  };

  return (
    <div className="admin-q-preview">
      <div className="admin-q-preview-badges">
        <span className="status-pill status-active">Class {question.classNumber || '—'}</span>
        {question.olympiad && <span className="status-pill status-pending">{question.olympiad}</span>}
        <span className="status-pill status-created">{question.subject || 'Subject'}</span>
        {question.chapter && <span className="muted small">Ch: {question.chapter}</span>}
        <span className="muted small">Marks: +{question.marks || 1}{Number(question.negativeMarks) > 0 ? ` / -${question.negativeMarks}` : ''}</span>
      </div>
      <h3>{question.questionText || question.question || 'Question preview will appear here…'}</h3>
      {question.imageUrl && (
        <div className="admin-media-box">
          <small className="muted">Image Attachment:</small>
          <img src={question.imageUrl} alt="Question visual" />
        </div>
      )}
      {question.diagramUrl && (
        <div className="admin-media-box">
          <small className="muted">Diagram Attachment:</small>
          <img src={question.diagramUrl} alt="Question diagram" />
        </div>
      )}
      <div className="admin-preview-options">
        {LETTERS.map(l => {
          const isAns = correctList.includes(l);
          return (
            <div key={l} className={`admin-preview-opt ${isAns ? 'is-correct' : ''}`}>
              <strong>{l}</strong>
              <span>{options[l] || '—'}</span>
              {isAns && <em>✓ Correct</em>}
            </div>
          );
        })}
      </div>
      {question.explanation && (
        <div className="admin-preview-exp">
          <strong>Explanation ({qType}):</strong>
          <p>{question.explanation}</p>
        </div>
      )}
    </div>
  );
}

function QuestionEditorModal({ open, initialQuestion, catalog, onClose, onSave, busy }) {
  const defaultDraft = {
    classNumber: 5,
    olympiad: 'NSO',
    subject: 'Science',
    chapter: '',
    topic: '',
    questionType: 'single_mcq',
    questionText: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: 'A',
    explanation: '',
    difficulty: 'medium',
    marks: 1,
    negativeMarks: 0,
    imageUrl: '',
    diagramUrl: '',
    sourceAuthor: '',
    publicationStatus: 'published'
  };

  const [form, setForm] = useState(defaultDraft);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialQuestion) {
      setForm({
        ...defaultDraft,
        ...initialQuestion,
        questionText: initialQuestion.questionText || initialQuestion.question || '',
        optionA: initialQuestion.optionA ?? initialQuestion.options?.A ?? '',
        optionB: initialQuestion.optionB ?? initialQuestion.options?.B ?? '',
        optionC: initialQuestion.optionC ?? initialQuestion.options?.C ?? '',
        optionD: initialQuestion.optionD ?? initialQuestion.options?.D ?? '',
        correctAnswer: initialQuestion.correctAnswer || initialQuestion.answer || 'A'
      });
    } else {
      setForm(defaultDraft);
    }
  }, [open, initialQuestion]);

  if (!open) return null;

  const classNum = Number(form.classNumber) || 5;
  const applicableOlympiads = (catalog?.olympiads || []).filter(o => o.activeStatus && o.applicableClasses.includes(classNum));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await onSave(form, initialQuestion?.questionId || null);
    } catch (err) {
      setError(err.message || 'Could not save question.');
    }
  }

  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card modal-xl" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">QUESTION BANK EDITOR</div>
            <h2>{initialQuestion?.questionId ? `Edit Question (${initialQuestion.questionId})` : 'Add New Question'}</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close editor">×</button>
        </div>

        <form className="admin-q-editor-layout" onSubmit={handleSubmit}>
          <div className="admin-q-form-col">
            <div className="admin-form-grid-3">
              <label>Class
                <select value={form.classNumber} onChange={e => setForm(f => ({ ...f, classNumber: Number(e.target.value) }))}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(c => (
                    <option key={c} value={c}>Class {c}</option>
                  ))}
                </select>
              </label>
              <label>Olympiad
                <select value={form.olympiad} onChange={e => setForm(f => ({ ...f, olympiad: e.target.value }))}>
                  <option value="">General / All</option>
                  {applicableOlympiads.map(o => <option key={o.code} value={o.code}>{o.code} — {o.name}</option>)}
                  {form.olympiad && !applicableOlympiads.some(o => o.code === form.olympiad) && (
                    <option value={form.olympiad}>{form.olympiad}</option>
                  )}
                </select>
              </label>
              <label>Subject *
                <input value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="e.g. Mathematics" required />
              </label>
            </div>

            <div className="admin-form-grid-3">
              <label>Chapter
                <input value={form.chapter} onChange={e => setForm(f => ({ ...f, chapter: e.target.value }))} placeholder="e.g. Fractions" />
              </label>
              <label>Topic
                <input value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} placeholder="e.g. Equivalent Fractions" />
              </label>
              <label>Question Type
                <select value={form.questionType} onChange={e => setForm(f => ({ ...f, questionType: e.target.value }))}>
                  {QUESTION_TYPES.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                </select>
              </label>
            </div>

            <label>Question Text *
              <textarea rows={3} value={form.questionText} onChange={e => setForm(f => ({ ...f, questionText: e.target.value }))} required />
            </label>

            <div className="admin-form-grid-2">
              <label>Option A *<input value={form.optionA} onChange={e => setForm(f => ({ ...f, optionA: e.target.value }))} required /></label>
              <label>Option B *<input value={form.optionB} onChange={e => setForm(f => ({ ...f, optionB: e.target.value }))} required /></label>
              <label>Option C *<input value={form.optionC} onChange={e => setForm(f => ({ ...f, optionC: e.target.value }))} required /></label>
              <label>Option D *<input value={form.optionD} onChange={e => setForm(f => ({ ...f, optionD: e.target.value }))} required /></label>
            </div>

            <div className="admin-form-grid-4">
              <label>Correct Answer *
                {form.questionType === 'multi_mcq' ? (
                  <input value={form.correctAnswer} onChange={e => setForm(f => ({ ...f, correctAnswer: e.target.value.toUpperCase() }))} placeholder="A,C" required />
                ) : (
                  <select value={form.correctAnswer} onChange={e => setForm(f => ({ ...f, correctAnswer: e.target.value }))}>
                    {LETTERS.map(l => <option key={l} value={l}>Option {l}</option>)}
                  </select>
                )}
              </label>
              <label>Difficulty
                <select value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
              <label>Marks
                <input type="number" step="0.25" min="0.25" value={form.marks} onChange={e => setForm(f => ({ ...f, marks: e.target.value }))} required />
              </label>
              <label>Negative Marks
                <input type="number" step="0.25" min="0" value={form.negativeMarks} onChange={e => setForm(f => ({ ...f, negativeMarks: e.target.value }))} required />
              </label>
            </div>

            <label>Explanation
              <textarea rows={2} value={form.explanation} onChange={e => setForm(f => ({ ...f, explanation: e.target.value }))} placeholder="Step-by-step student-friendly explanation" />
            </label>

            <div className="admin-form-grid-2">
              <label>Image URL (optional / Image MCQ)
                <input value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} placeholder="https://..." />
              </label>
              <label>Diagram URL (optional / Diagram MCQ)
                <input value={form.diagramUrl} onChange={e => setForm(f => ({ ...f, diagramUrl: e.target.value }))} placeholder="https://..." />
              </label>
            </div>

            <div className="admin-form-grid-2">
              <label>Source or Author
                <input value={form.sourceAuthor} onChange={e => setForm(f => ({ ...f, sourceAuthor: e.target.value }))} placeholder="Editorial team / Reference" />
              </label>
              <label>Publication Status
                <select value={form.publicationStatus} onChange={e => setForm(f => ({ ...f, publicationStatus: e.target.value }))}>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </label>
            </div>

            {error && <div className="error">{error}</div>}
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="primary" disabled={busy}>
                {busy ? 'Saving…' : (initialQuestion?.questionId ? 'Save Changes' : 'Add Question')}
              </button>
            </div>
          </div>

          <div className="admin-q-preview-col">
            <div className="eyebrow">LIVE STUDENT PREVIEW</div>
            <QuestionPreviewPanel question={form} />
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

function BulkImportModal({ open, apiBase, adminHeaders, request, onClose, onImported }) {
  const [fileName, setFileName] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [editableRows, setEditableRows] = useState([]);
  const [commitResult, setCommitResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFileName('');
    setPreviewData(null);
    setEditableRows([]);
    setCommitResult(null);
    setError('');
  }, [open]);

  if (!open) return null;

  async function handleDownloadTemplate() {
    setError('');
    try {
      await downloadWithAdminAuth(
        `${apiBase}/admin/questions/template`,
        adminHeaders,
        'olympiq-questions-template.xlsx'
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function handleFilePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setCommitResult(null);
    setError('');
    setBusy(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await request('/admin/questions/import/preview', {
          method: 'POST',
          headers: adminHeaders,
          body: JSON.stringify({ filename: file.name, fileBase64: reader.result })
        });
        setPreviewData(res.summary);
        setEditableRows(res.rows || []);
      } catch (err) {
        setError(err.message || 'Could not parse uploaded file.');
      } finally {
        setBusy(false);
      }
    };
    reader.onerror = () => {
      setBusy(false);
      setError('Could not read selected file.');
    };
    reader.readAsDataURL(file);
  }

  function updateRowField(idx, field, value) {
    setEditableRows(prev => prev.map((entry, i) => (
      i === idx
        ? { ...entry, question: { ...entry.question, [field]: value } }
        : entry
    )));
  }

  async function revalidateRows() {
    if (!editableRows.length) return;
    setBusy(true); setError('');
    try {
      const rowsPayload = editableRows.map(r => ({ ...r.question, rowNumber: r.rowNumber }));
      const res = await request('/admin/questions/import/preview', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ rows: rowsPayload })
      });
      setPreviewData(res.summary);
      setEditableRows(res.rows || []);
    } catch (err) {
      setError(err.message || 'Validation failed.');
    } finally {
      setBusy(false);
    }
  }

  async function commitImport() {
    if (!editableRows.length) return;
    setBusy(true); setError('');
    try {
      const rowsPayload = editableRows.map(r => ({ ...r.question, rowNumber: r.rowNumber }));
      const res = await request('/admin/questions/import/commit', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ rows: rowsPayload })
      });
      setCommitResult(res);
      onImported?.();
    } catch (err) {
      setError(err.message || 'Bulk import failed.');
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card modal-xl" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">BULK QUESTION IMPORT</div>
            <h2>Excel (.xlsx / .xls) &amp; CSV Import</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close bulk import">×</button>
        </div>

        <div className="admin-import-toolbar">
          <button type="button" className="secondary" onClick={handleDownloadTemplate}>
            ⤓ Download Sample Excel Template
          </button>
          <label className="admin-upload-btn">
            <span>{fileName ? `Selected: ${fileName}` : 'Choose Excel or CSV File'}</span>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFilePick} disabled={busy} />
          </label>
          {editableRows.length > 0 && (
            <>
              <button type="button" className="secondary" onClick={revalidateRows} disabled={busy}>
                ↻ Re-Validate Edits
              </button>
              <button
                type="button"
                className="primary"
                disabled={busy || !(previewData?.validQuestions > 0)}
                onClick={commitImport}
              >
                Import {previewData?.validQuestions || 0} Valid Questions
              </button>
            </>
          )}
        </div>

        {error && <div className="error">{error}</div>}

        {commitResult && (
          <div className="notice-banner">
            Imported <strong>{commitResult.importedCount}</strong> valid questions out of {commitResult.totalRows} rows.
            {commitResult.invalidQuestions > 0 ? ` ${commitResult.invalidQuestions} invalid rows were skipped (never silently imported).` : ''}
            {commitResult.duplicateQuestions > 0 ? ` ${commitResult.duplicateQuestions} duplicates were skipped.` : ''}
          </div>
        )}

        {previewData && (
          <div className="admin-kpi-strip">
            <div><span>Total Rows</span><strong>{previewData.totalRows}</strong></div>
            <div><span>Valid Questions</span><strong>{previewData.validQuestions}</strong></div>
            <div><span>Invalid Questions</span><strong>{previewData.invalidQuestions}</strong></div>
            <div><span>Duplicate Questions</span><strong>{previewData.duplicateQuestions}</strong></div>
            <div><span>Imported</span><strong>{commitResult?.importedCount ?? 0}</strong></div>
          </div>
        )}

        {editableRows.length > 0 && (
          <div className="admin-table-wrap admin-import-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Status &amp; Errors</th>
                  <th>Class / Olympiad / Subject</th>
                  <th>Question Text</th>
                  <th>Options A–D</th>
                  <th>Answer &amp; Explanation</th>
                </tr>
              </thead>
              <tbody>
                {editableRows.map((entry, idx) => (
                  <tr key={entry.rowNumber} className={`import-row-${entry.status}`}>
                    <td><strong>#{entry.rowNumber}</strong></td>
                    <td>
                      <span className={`status-pill ${entry.status === 'valid' ? 'status-captured' : 'status-failed'}`}>
                        {entry.status}
                      </span>
                      {entry.errors?.length > 0 && (
                        <ul className="import-errors-list">
                          {entry.errors.map((msg, eIdx) => <li key={eIdx}>{msg}</li>)}
                        </ul>
                      )}
                    </td>
                    <td>
                      <div className="import-mini-stack">
                        <input type="number" min="1" max="12" value={entry.question.classNumber ?? ''} onChange={e => updateRowField(idx, 'classNumber', e.target.value)} placeholder="Class" />
                        <input value={entry.question.olympiad || ''} onChange={e => updateRowField(idx, 'olympiad', e.target.value)} placeholder="Olympiad" />
                        <input value={entry.question.subject || ''} onChange={e => updateRowField(idx, 'subject', e.target.value)} placeholder="Subject" />
                      </div>
                    </td>
                    <td>
                      <textarea rows={3} value={entry.question.questionText || ''} onChange={e => updateRowField(idx, 'questionText', e.target.value)} />
                    </td>
                    <td>
                      <div className="import-mini-stack">
                        <input value={entry.question.optionA || ''} onChange={e => updateRowField(idx, 'optionA', e.target.value)} placeholder="Option A" />
                        <input value={entry.question.optionB || ''} onChange={e => updateRowField(idx, 'optionB', e.target.value)} placeholder="Option B" />
                        <input value={entry.question.optionC || ''} onChange={e => updateRowField(idx, 'optionC', e.target.value)} placeholder="Option C" />
                        <input value={entry.question.optionD || ''} onChange={e => updateRowField(idx, 'optionD', e.target.value)} placeholder="Option D" />
                      </div>
                    </td>
                    <td>
                      <div className="import-mini-stack">
                        <input value={entry.question.correctAnswer || ''} onChange={e => updateRowField(idx, 'correctAnswer', e.target.value.toUpperCase())} placeholder="A/B/C/D" />
                        <textarea rows={2} value={entry.question.explanation || ''} onChange={e => updateRowField(idx, 'explanation', e.target.value)} placeholder="Explanation" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function AdminQuestionBankTab({ apiBase, request, adminHeaders, catalog, canWrite, onChanged }) {
  const [questions, setQuestions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterOlympiad, setFilterOlympiad] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [editingQuestion, setEditingQuestion] = useState(null); // null | {} | questionObj
  const [previewQuestion, setPreviewQuestion] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);

  async function loadQuestions() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (filterClass) params.set('class', filterClass);
      if (filterOlympiad) params.set('olympiad', filterOlympiad);
      if (filterSubject) params.set('subject', filterSubject);
      if (filterDifficulty) params.set('difficulty', filterDifficulty);
      if (filterStatus) params.set('status', filterStatus);
      params.set('limit', '200');
      const data = await request(`/admin/questions?${params.toString()}`, { headers: adminHeaders });
      setQuestions(data.questions || []);
      setTotal(Number(data.total || 0));
    } catch (err) {
      setError(err.message || 'Could not load questions.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, [filterClass, filterOlympiad, filterSubject, filterDifficulty, filterStatus]);

  async function handleSaveQuestion(formData, questionId) {
    setBusy(true);
    try {
      if (questionId) {
        await request(`/admin/questions/${encodeURIComponent(questionId)}`, {
          method: 'PUT',
          headers: adminHeaders,
          body: JSON.stringify(formData)
        });
        setNotice(`Question ${questionId} updated.`);
      } else {
        await request('/admin/questions', {
          method: 'POST',
          headers: adminHeaders,
          body: JSON.stringify(formData)
        });
        setNotice('New question created.');
      }
      setEditingQuestion(null);
      await loadQuestions();
      onChanged?.();
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicate(q) {
    setBusy(true); setError(''); setNotice('');
    try {
      const res = await request(`/admin/questions/${encodeURIComponent(q.questionId)}/duplicate`, {
        method: 'POST',
        headers: adminHeaders
      });
      setNotice(`Duplicated as draft (${res.question.questionId}).`);
      await loadQuestions();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(q) {
    if (!window.confirm(`Delete question "${q.questionText.slice(0, 80)}"? Existing student exam snapshots stay preserved.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/admin/questions/${encodeURIComponent(q.questionId)}`, {
        method: 'DELETE',
        headers: adminHeaders
      });
      setNotice(`Question ${q.questionId} deleted.`);
      await loadQuestions();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleExport(format) {
    setError('');
    try {
      const params = new URLSearchParams({ format });
      if (search.trim()) params.set('q', search.trim());
      if (filterClass) params.set('class', filterClass);
      if (filterOlympiad) params.set('olympiad', filterOlympiad);
      if (filterSubject) params.set('subject', filterSubject);
      if (filterDifficulty) params.set('difficulty', filterDifficulty);
      if (filterStatus) params.set('status', filterStatus);
      await downloadWithAdminAuth(
        `${apiBase}/admin/questions/export?${params.toString()}`,
        adminHeaders,
        `olympiq-questions.${format}`
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSyncFolder() {
    setBusy(true); setError(''); setNotice('');
    try {
      const res = await request('/admin/questions/sync-folder', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ force: false })
      });
      const added = (res.summaries || []).reduce((s, item) => s + Number(item.importedQuestions || 0), 0);
      setNotice(added > 0
        ? `Synced ${added} new questions & class-wise mock tests from server/data workbooks.`
        : 'All server/data Excel workbooks are already synced.');
      await loadQuestions();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-pane-stack">
      <div className="admin-section-toolbar">
        <div>
          <h2>Question Bank ({total})</h2>
          <p className="muted small">Create, edit, search, bulk import via Excel/CSV, or export validated Olympiad MCQs.</p>
        </div>
        <div className="admin-toolbar-actions">
          {canWrite && (
            <>
              <button type="button" className="primary" onClick={() => setEditingQuestion({})}>+ Add Question</button>
              <button type="button" className="action-outline-accent" onClick={() => setShowImportModal(true)}>↑ Bulk Import Excel/CSV</button>
              <button type="button" className="secondary" disabled={busy} onClick={handleSyncFolder}>↻ Sync Server Excel Files</button>
            </>
          )}
          <button type="button" className="secondary" onClick={() => handleExport('xlsx')}>⤓ Export Excel</button>
          <button type="button" className="secondary" onClick={() => handleExport('csv')}>⤓ Export CSV</button>
        </div>
      </div>

      <div className="admin-filters-bar">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') loadQuestions(); }}
          placeholder="Search Question ID, text, chapter, topic, or author…"
        />
        <select value={filterClass} onChange={e => setFilterClass(e.target.value)}>
          <option value="">All Classes (1–12)</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map(c => <option key={c} value={c}>Class {c}</option>)}
        </select>
        <select value={filterOlympiad} onChange={e => setFilterOlympiad(e.target.value)}>
          <option value="">All Olympiads</option>
          {(catalog?.olympiads || []).map(o => <option key={o.code} value={o.code}>{o.code}</option>)}
        </select>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}>
          <option value="">All Subjects</option>
          {(catalog?.subjects || []).map(s => <option key={s.subjectId} value={s.name}>{s.name}</option>)}
        </select>
        <select value={filterDifficulty} onChange={e => setFilterDifficulty(e.target.value)}>
          <option value="">All Difficulty</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <button type="button" className="secondary" onClick={loadQuestions}>Search</button>
      </div>

      {notice && <div className="notice-banner">{notice}</div>}
      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading Question Bank…</span></div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Class / Olympiad / Subject</th>
                <th>Type &amp; Difficulty</th>
                <th>Marks</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {questions.length === 0 ? (
                <tr><td colSpan={6} className="muted">No questions match the selected filters.</td></tr>
              ) : questions.map(q => (
                <tr key={q.questionId}>
                  <td>
                    <strong className="admin-q-snippet">{q.questionText}</strong>
                    <div className="muted small mono">{q.questionId}{q.chapter ? ` · Ch: ${q.chapter}` : ''}{q.topic ? ` · ${q.topic}` : ''}</div>
                  </td>
                  <td>
                    <div>Class {q.classNumber} · <strong>{q.subject}</strong></div>
                    <div className="muted small">{q.olympiad || 'General'}</div>
                  </td>
                  <td>
                    <div>{q.questionType}</div>
                    <div className="muted small">{q.difficulty} · Ans: {q.correctAnswer}</div>
                  </td>
                  <td>
                    <div>+{q.marks}</div>
                    {q.negativeMarks > 0 && <div className="muted small">-{q.negativeMarks}</div>}
                  </td>
                  <td>
                    <span className={`status-pill ${q.publicationStatus === 'published' ? 'status-captured' : 'status-pending'}`}>
                      {q.publicationStatus}
                    </span>
                  </td>
                  <td className="admin-cell-actions">
                    <button type="button" className="secondary" onClick={() => setPreviewQuestion(q)}>Preview</button>
                    {canWrite && (
                      <>
                        <button type="button" className="secondary" onClick={() => setEditingQuestion(q)}>Edit</button>
                        <button type="button" className="secondary" disabled={busy} onClick={() => handleDuplicate(q)}>Duplicate</button>
                        <button type="button" className="secondary" disabled={busy} onClick={() => handleDelete(q)}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <QuestionEditorModal
        open={Boolean(editingQuestion)}
        initialQuestion={editingQuestion?.questionId ? editingQuestion : null}
        catalog={catalog}
        onClose={() => setEditingQuestion(null)}
        onSave={handleSaveQuestion}
        busy={busy}
      />

      {previewQuestion && createPortal(
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPreviewQuestion(null)}>
          <div className="modal-card modal-wide" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">QUESTION PREVIEW</div>
                <h2>{previewQuestion.questionId}</h2>
              </div>
              <button type="button" className="icon-close-btn" onClick={() => setPreviewQuestion(null)}>×</button>
            </div>
            <QuestionPreviewPanel question={previewQuestion} />
          </div>
        </div>,
        document.body
      )}

      <BulkImportModal
        open={showImportModal}
        apiBase={apiBase}
        adminHeaders={adminHeaders}
        request={request}
        onClose={() => setShowImportModal(false)}
        onImported={() => { loadQuestions(); onChanged?.(); }}
      />
    </div>
  );
}

export function AdminCatalogTab({ request, adminHeaders, catalog, canWrite, onRefresh }) {
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [editingOlympiadId, setEditingOlympiadId] = useState('');
  const [olForm, setOlForm] = useState({
    code: '',
    name: '',
    description: '',
    applicableClasses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    defaultDurationMinutes: 30,
    defaultMarksPerQuestion: 1,
    defaultNegativeMarks: 0,
    activeStatus: true
  });

  const [subForm, setSubForm] = useState({ classNumber: 5, olympiadCode: 'NSO', subjectName: '' });
  const [chapForm, setChapForm] = useState({ classNumber: 5, olympiadCode: 'NSO', subjectName: 'Science', chapterName: '' });

  async function toggleClass(clsItem) {
    setBusy(true); setError(''); setNotice('');
    try {
      await request(`/admin/classes/${clsItem.classNumber}`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ activeStatus: !clsItem.activeStatus })
      });
      setNotice(`Class ${clsItem.classNumber} is now ${clsItem.activeStatus ? 'disabled' : 'enabled'}.`);
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function startEditOlympiad(o) {
    setEditingOlympiadId(o.categoryId);
    setOlForm({
      code: o.code,
      name: o.name,
      description: o.description || '',
      applicableClasses: [...o.applicableClasses],
      defaultDurationMinutes: o.defaultDurationMinutes,
      defaultMarksPerQuestion: o.defaultMarksPerQuestion,
      defaultNegativeMarks: o.defaultNegativeMarks,
      activeStatus: Boolean(o.activeStatus)
    });
  }

  function resetOlympiadForm() {
    setEditingOlympiadId('');
    setOlForm({
      code: '',
      name: '',
      description: '',
      applicableClasses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      defaultDurationMinutes: 30,
      defaultMarksPerQuestion: 1,
      defaultNegativeMarks: 0,
      activeStatus: true
    });
  }

  function toggleApplicableClass(clsNum) {
    setOlForm(prev => ({
      ...prev,
      applicableClasses: prev.applicableClasses.includes(clsNum)
        ? prev.applicableClasses.filter(c => c !== clsNum)
        : [...prev.applicableClasses, clsNum].sort((a, b) => a - b)
    }));
  }

  async function saveOlympiad(e) {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (editingOlympiadId) {
        await request(`/admin/olympiads/${encodeURIComponent(editingOlympiadId)}`, {
          method: 'PUT',
          headers: adminHeaders,
          body: JSON.stringify(olForm)
        });
        setNotice(`Updated Olympiad category "${olForm.code}".`);
      } else {
        await request('/admin/olympiads', {
          method: 'POST',
          headers: adminHeaders,
          body: JSON.stringify(olForm)
        });
        setNotice(`Added Olympiad category "${olForm.code}".`);
      }
      resetOlympiadForm();
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function assignSubject(e) {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await request('/admin/subjects/assign', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify(subForm)
      });
      setNotice(`Assigned "${subForm.subjectName}" to Class ${subForm.classNumber}.`);
      setSubForm(p => ({ ...p, subjectName: '' }));
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createChapter(e) {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await request('/admin/chapters', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify(chapForm)
      });
      setNotice(`Added chapter "${chapForm.chapterName}".`);
      setChapForm(p => ({ ...p, chapterName: '' }));
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-pane-stack">
      {notice && <div className="notice-banner">{notice}</div>}
      {error && <div className="error">{error}</div>}

      <div className="admin-catalog-block">
        <h3>Classes (1 to 12)</h3>
        <div className="admin-class-chips">
          {(catalog?.classes || []).map(cls => (
            <button
              key={cls.classNumber}
              type="button"
              disabled={!canWrite || busy}
              className={`admin-class-chip ${cls.activeStatus ? 'active' : 'disabled'}`}
              onClick={() => toggleClass(cls)}
            >
              <strong>{cls.label}</strong>
              <small>{cls.activeStatus ? 'Active' : 'Disabled'}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="admin-pane-grid">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Olympiad</th>
                <th>Applicable Classes</th>
                <th>Default Pattern</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(catalog?.olympiads || []).map(o => (
                <tr key={o.categoryId}>
                  <td>
                    <strong>{o.code}</strong> — {o.name}
                    <div className="muted small">{o.description}</div>
                  </td>
                  <td className="mono small">
                    {o.applicableClasses.length === 12 ? 'Classes 1–12' : o.applicableClasses.map(c => `C${c}`).join(', ')}
                  </td>
                  <td className="small">
                    {o.defaultDurationMinutes}m · +{o.defaultMarksPerQuestion} / -{o.defaultNegativeMarks}
                  </td>
                  <td>
                    <span className={`status-pill ${o.activeStatus ? 'status-captured' : 'status-failed'}`}>
                      {o.activeStatus ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="admin-cell-actions">
                    {canWrite && (
                      <>
                        <button type="button" className="secondary" onClick={() => startEditOlympiad(o)}>Edit</button>
                        <button
                          type="button"
                          className="secondary"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              await request(`/admin/olympiads/${encodeURIComponent(o.categoryId)}`, {
                                method: 'PUT',
                                headers: adminHeaders,
                                body: JSON.stringify({ activeStatus: !o.activeStatus })
                              });
                              await onRefresh?.();
                            } catch (err) {
                              setError(err.message);
                            } finally {
                              setBusy(false);
                            }
                          }}
                        >
                          {o.activeStatus ? 'Disable' : 'Enable'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {canWrite && (
          <form className="admin-side-form" onSubmit={saveOlympiad}>
            <h3>{editingOlympiadId ? `Edit ${olForm.code}` : 'Add Olympiad Category'}</h3>
            <div className="admin-two-col">
              <label>Code *<input value={olForm.code} onChange={e => setOlForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="IMO" required /></label>
              <label>Default Duration (m)<input type="number" min="1" value={olForm.defaultDurationMinutes} onChange={e => setOlForm(f => ({ ...f, defaultDurationMinutes: e.target.value }))} required /></label>
            </div>
            <label>Category Name *<input value={olForm.name} onChange={e => setOlForm(f => ({ ...f, name: e.target.value }))} placeholder="International Math Olympiad" required /></label>
            <label>Description<input value={olForm.description} onChange={e => setOlForm(f => ({ ...f, description: e.target.value }))} /></label>
            <div className="admin-two-col">
              <label>Default Marks/Q<input type="number" step="0.25" min="0.25" value={olForm.defaultMarksPerQuestion} onChange={e => setOlForm(f => ({ ...f, defaultMarksPerQuestion: e.target.value }))} required /></label>
              <label>Default Negative Marks<input type="number" step="0.25" min="0" value={olForm.defaultNegativeMarks} onChange={e => setOlForm(f => ({ ...f, defaultNegativeMarks: e.target.value }))} required /></label>
            </div>
            <div className="admin-classes-checklist">
              <small>Applicable Classes:</small>
              <div className="admin-classes-pills">
                {Array.from({ length: 12 }, (_, i) => i + 1).map(c => (
                  <button
                    key={c}
                    type="button"
                    className={`mini-class-pill ${olForm.applicableClasses.includes(c) ? 'selected' : ''}`}
                    onClick={() => toggleApplicableClass(c)}
                  >
                    C{c}
                  </button>
                ))}
              </div>
            </div>
            <div className="modal-actions">
              {editingOlympiadId && <button type="button" className="secondary" onClick={resetOlympiadForm}>New Category</button>}
              <button type="submit" className="primary" disabled={busy}>{editingOlympiadId ? 'Save Category' : 'Add Category'}</button>
            </div>
          </form>
        )}
      </div>

      {canWrite && (
        <div className="admin-two-col-forms">
          <form className="admin-side-form" onSubmit={assignSubject}>
            <h3>Assign Subject to Class / Olympiad</h3>
            <div className="admin-form-grid-3">
              <select value={subForm.classNumber} onChange={e => setSubForm(s => ({ ...s, classNumber: Number(e.target.value) }))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(c => <option key={c} value={c}>Class {c}</option>)}
              </select>
              <input value={subForm.olympiadCode} onChange={e => setSubForm(s => ({ ...s, olympiadCode: e.target.value.toUpperCase() }))} placeholder="Olympiad (optional)" />
              <input value={subForm.subjectName} onChange={e => setSubForm(s => ({ ...s, subjectName: e.target.value }))} placeholder="Subject Name *" required />
            </div>
            <button type="submit" className="primary" disabled={busy}>Assign Subject</button>
          </form>

          <form className="admin-side-form" onSubmit={createChapter}>
            <h3>Assign Chapter to Class / Subject</h3>
            <div className="admin-form-grid-3">
              <select value={chapForm.classNumber} onChange={e => setChapForm(c => ({ ...c, classNumber: Number(e.target.value) }))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(c => <option key={c} value={c}>Class {c}</option>)}
              </select>
              <input value={chapForm.subjectName} onChange={e => setChapForm(c => ({ ...c, subjectName: e.target.value }))} placeholder="Subject Name *" required />
              <input value={chapForm.chapterName} onChange={e => setChapForm(c => ({ ...c, chapterName: e.target.value }))} placeholder="Chapter Name *" required />
            </div>
            <button type="submit" className="primary" disabled={busy}>Add Chapter</button>
          </form>
        </div>
      )}

      {(catalog?.chapters || []).length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Subject</th>
                <th>Olympiad</th>
                <th>Chapter</th>
                {canWrite && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {catalog.chapters.map(ch => (
                <tr key={ch.chapterId}>
                  <td>Class {ch.classNumber}</td>
                  <td>{ch.subjectName}</td>
                  <td>{ch.olympiadCode || 'All'}</td>
                  <td><strong>{ch.chapterName}</strong></td>
                  {canWrite && (
                    <td>
                      <button
                        type="button"
                        className="secondary"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await request(`/admin/chapters/${encodeURIComponent(ch.chapterId)}`, { method: 'DELETE', headers: adminHeaders });
                            await onRefresh?.();
                          } catch (err) {
                            setError(err.message);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
