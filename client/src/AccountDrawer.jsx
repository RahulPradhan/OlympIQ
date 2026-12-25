import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const FEEDBACK_CATEGORIES = [
  { id: 'overall', label: 'Overall App' },
  { id: 'mock_tests', label: 'Mock Tests' },
  { id: 'lessons', label: 'Audio Lessons' },
  { id: 'questions', label: 'Questions' },
  { id: 'suggestion', label: 'Suggestion / Bug' }
];

const RATING_LABELS = {
  5: 'Awesome! Loved it ⭐',
  4: 'Great experience! 😊',
  3: 'Good, keeps helping 👍',
  2: 'Okay, can be better 💡',
  1: 'Needs improvement 🛠️'
};

function formatDateShort(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AccountDrawer({
  open,
  onClose,
  student,
  onStudentUpdated,
  subscription = null,
  examHistory = [],
  classes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  bookmarksCount = 0,
  previousIncorrectCount = 0,
  includePhotoInPdf = false,
  onToggleIncludePhoto,
  downloadingPdf = false,
  onDownloadAttemptPdf,
  onReviewAttempt,
  onOpenPlans,
  onOpenPaymentHistory,
  onOpenPerformance,
  onOpenBookmarks,
  onStartIncorrectPractice,
  onOpenPractice,
  theme = 'light',
  onToggleTheme,
  onLogout,
  request
}) {
  const [activeTab, setActiveTab] = useState('profile');
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Edit Personal Info state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', preferredClass: '', school: '', city: '' });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Contact (Email / Mobile) state
  const [contactForm, setContactForm] = useState({ email: '', mobile: '', currentPassword: '' });
  const [contactBusy, setContactBusy] = useState(false);
  const [contactMsg, setContactMsg] = useState('');
  const [contactErr, setContactErr] = useState('');

  // Password state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  // Rate & Feedback state
  const [rating, setRating] = useState(5);
  const [fbCategory, setFbCategory] = useState('overall');
  const [fbMessage, setFbMessage] = useState('');
  const [fbBusy, setFbBusy] = useState(false);
  const [fbMsg, setFbMsg] = useState('');
  const [fbErr, setFbErr] = useState('');
  const [fbHistory, setFbHistory] = useState([]);
  const [fbLoaded, setFbLoaded] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [student?.avatarUrl]);

  useEffect(() => {
    if (!open || !student) return;
    setProfileForm({
      name: student.name || '',
      preferredClass: student.preferredClass || '',
      school: student.school || '',
      city: student.city || ''
    });
    setContactForm({
      email: student.email || '',
      mobile: student.mobile || '',
      currentPassword: ''
    });
    setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setProfileMsg(''); setProfileErr('');
    setContactMsg(''); setContactErr('');
    setPwMsg(''); setPwErr('');
    setFbMsg(''); setFbErr('');
    setEditingProfile(false);
  }, [open, student]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || activeTab !== 'feedback' || fbLoaded || !request) return;
    request('/me/feedback')
      .then(data => {
        if (Array.isArray(data?.feedback)) setFbHistory(data.feedback);
        setFbLoaded(true);
      })
      .catch(() => {});
  }, [open, activeTab, fbLoaded, request]);

  if (!open || !student) return null;

  const isGoogleUser = student.authProvider === 'google' || Boolean(student.avatarUrl);
  const isPremium = Boolean(subscription?.isPremium);
  const planName = subscription?.planName || (isPremium ? 'Premium Plan' : 'Free Plan');
  const bestScore = examHistory.length
    ? Math.max(...examHistory.map(item => Math.round(Number(item?.percentage ?? 0))))
    : 0;
  const latestAttempt = examHistory[0] || null;
  const emailChanged = contactForm.email.trim().toLowerCase() !== String(student.email || '').toLowerCase();

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileBusy(true); setProfileMsg(''); setProfileErr('');
    try {
      const data = await request('/me/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm)
      });
      if (data?.student) onStudentUpdated?.(data.student);
      setEditingProfile(false);
      setProfileMsg('Personal information updated.');
    } catch (err) {
      setProfileErr(err.message || 'Could not update profile.');
    } finally {
      setProfileBusy(false);
    }
  }

  async function handleSaveContact(e) {
    e.preventDefault();
    setContactBusy(true); setContactMsg(''); setContactErr('');
    try {
      const data = await request('/me/contact', {
        method: 'PUT',
        body: JSON.stringify(contactForm)
      });
      if (data?.student) onStudentUpdated?.(data.student);
      setContactForm(prev => ({ ...prev, currentPassword: '' }));
      setContactMsg('Email ID and mobile number updated.');
    } catch (err) {
      setContactErr(err.message || 'Could not update contact details.');
    } finally {
      setContactBusy(false);
    }
  }

  async function handleSavePassword(e) {
    e.preventDefault();
    setPwErr(''); setPwMsg('');
    if (pwForm.newPassword.length < 6) {
      setPwErr('New password must be at least 6 characters long.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New password and Confirm password do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const data = await request('/me/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword
        })
      });
      if (data?.student) onStudentUpdated?.(data.student);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg(student.hasPassword ? 'Password changed successfully.' : 'Backup password set successfully.');
    } catch (err) {
      setPwErr(err.message || 'Could not update password.');
    } finally {
      setPwBusy(false);
    }
  }

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    setFbBusy(true); setFbErr(''); setFbMsg('');
    try {
      const data = await request('/me/feedback', {
        method: 'POST',
        body: JSON.stringify({
          rating,
          category: fbCategory,
          message: fbMessage
        })
      });
      if (data?.feedback) {
        setFbHistory(prev => [data.feedback, ...prev]);
      }
      setFbMessage('');
      setFbMsg('Thank you! Your rating and feedback mean a lot to Team OlympIQ.');
    } catch (err) {
      setFbErr(err.message || 'Could not submit feedback.');
    } finally {
      setFbBusy(false);
    }
  }

  const drawerNode = (
    <div
      className="account-drawer-backdrop"
      role="presentation"
      onClick={e => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <aside
        className="account-drawer-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-drawer-title"
      >
        {/* Drawer Header */}
        <div className="account-drawer-header">
          <div className="account-drawer-user">
            {student.avatarUrl && !avatarFailed ? (
              <span className="account-drawer-avatar has-photo">
                <img
                  src={student.avatarUrl}
                  alt={student.name || 'Student photo'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                />
              </span>
            ) : (
              <span className="account-drawer-avatar">
                {student.name?.[0]?.toUpperCase() || 'S'}
              </span>
            )}
            <div className="account-drawer-identity">
              <h2 id="account-drawer-title">{student.name}</h2>
              <p>{student.email}</p>
              <div className="account-drawer-badges">
                <span className={`acc-badge ${isPremium ? 'is-premium' : 'is-free'}`}>
                  {isPremium ? `★ ${planName}` : planName}
                </span>
                <span className="acc-badge is-auth">
                  {isGoogleUser ? 'Google Linked' : 'Email Account'}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="account-drawer-close"
            onClick={onClose}
            aria-label="Close account panel"
          >
            ✕
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="account-drawer-tabs" role="tablist" aria-label="Account sections">
          {[
            ['profile', 'Profile'],
            ['results', 'Plan & Results'],
            ['security', 'Security'],
            ['feedback', 'Rate & Feedback']
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={`account-tab-btn${activeTab === id ? ' is-active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Drawer Scrollable Body */}
        <div className="account-drawer-body">
          {activeTab === 'profile' && (
            <div className="account-stack">
              <div className="account-kpi-grid">
                <div className="account-kpi-card">
                  <strong>{examHistory.length}</strong>
                  <span>Tests Taken</span>
                </div>
                <div className="account-kpi-card">
                  <strong>{bestScore}%</strong>
                  <span>Best Score</span>
                </div>
                <div className="account-kpi-card">
                  <strong>{bookmarksCount}</strong>
                  <span>Bookmarks</span>
                </div>
                <div className="account-kpi-card">
                  <strong>{student.preferredClass ? `Cl. ${student.preferredClass}` : 'All'}</strong>
                  <span>Class</span>
                </div>
              </div>

              <div className="account-card">
                <div className="account-card-head">
                  <div>
                    <div className="eyebrow">STUDENT PROFILE</div>
                    <h3>Personal Information</h3>
                  </div>
                  <button
                    type="button"
                    className="account-mini-btn"
                    onClick={() => {
                      setEditingProfile(v => !v);
                      setProfileErr('');
                      setProfileMsg('');
                    }}
                  >
                    {editingProfile ? 'Cancel' : '✎ Edit Info'}
                  </button>
                </div>

                {profileMsg && <div className="account-notice is-ok">{profileMsg}</div>}
                {profileErr && <div className="account-notice is-err">{profileErr}</div>}

                {editingProfile ? (
                  <form className="account-form" onSubmit={handleSaveProfile}>
                    <label>
                      <span>Full Name</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={profileForm.name}
                        onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Student full name"
                      />
                    </label>
                    <label>
                      <span>Preferred Class</span>
                      <select
                        value={profileForm.preferredClass}
                        onChange={e => setProfileForm(f => ({ ...f, preferredClass: e.target.value }))}
                      >
                        <option value="">Not specified</option>
                        {classes.map(cls => (
                          <option key={cls} value={String(cls)}>Class {cls}</option>
                        ))}
                      </select>
                    </label>
                    <div className="account-form-row">
                      <label>
                        <span>School Name (Optional)</span>
                        <input
                          type="text"
                          value={profileForm.school}
                          onChange={e => setProfileForm(f => ({ ...f, school: e.target.value }))}
                          placeholder="e.g. Delhi Public School"
                        />
                      </label>
                      <label>
                        <span>City (Optional)</span>
                        <input
                          type="text"
                          value={profileForm.city}
                          onChange={e => setProfileForm(f => ({ ...f, city: e.target.value }))}
                          placeholder="e.g. Kolkata"
                        />
                      </label>
                    </div>
                    <button type="submit" className="primary account-submit-btn" disabled={profileBusy}>
                      {profileBusy ? 'Saving…' : 'Save Personal Info'}
                    </button>
                  </form>
                ) : (
                  <div className="account-info-grid">
                    <div className="account-info-item">
                      <span>Full Name</span>
                      <strong>{student.name || '—'}</strong>
                    </div>
                    <div className="account-info-item">
                      <span>Email ID</span>
                      <strong>{student.email || '—'}</strong>
                    </div>
                    <div className="account-info-item">
                      <span>Mobile Number</span>
                      <strong>{student.mobile || 'Not added'}</strong>
                    </div>
                    <div className="account-info-item">
                      <span>Preferred Class</span>
                      <strong>{student.preferredClass ? `Class ${student.preferredClass}` : 'Not set'}</strong>
                    </div>
                    <div className="account-info-item">
                      <span>School</span>
                      <strong>{student.school || 'Not added'}</strong>
                    </div>
                    <div className="account-info-item">
                      <span>City</span>
                      <strong>{student.city || 'Not added'}</strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="account-card">
                <div className="account-card-head">
                  <div>
                    <div className="eyebrow">STUDY SHORTCUTS</div>
                    <h3>Quick Actions</h3>
                  </div>
                </div>
                <div className="account-quick-actions">
                  <button
                    type="button"
                    className="account-quick-btn"
                    onClick={() => { onClose?.(); onOpenBookmarks?.(); }}
                  >
                    <span>★ Bookmarked Questions ({bookmarksCount})</span>
                    <b>→</b>
                  </button>
                  {previousIncorrectCount > 0 && (
                    <button
                      type="button"
                      className="account-quick-btn"
                      onClick={() => { onClose?.(); onStartIncorrectPractice?.(); }}
                    >
                      <span>↻ Practice Mistakes ({previousIncorrectCount})</span>
                      <b>→</b>
                    </button>
                  )}
                  <button
                    type="button"
                    className="account-quick-btn"
                    onClick={() => { onClose?.(); onOpenPerformance?.(); }}
                  >
                    <span>📊 Performance &amp; Analytics</span>
                    <b>→</b>
                  </button>
                  <button
                    type="button"
                    className="account-quick-btn"
                    onClick={onToggleTheme}
                  >
                    <span>{theme === 'dark' ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode'}</span>
                    <b>Toggle</b>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'results' && (
            <div className="account-stack">
              <div className={`account-card account-plan-card${isPremium ? ' is-premium' : ''}`}>
                <div className="account-card-head">
                  <div>
                    <div className="eyebrow">CURRENT PLAN</div>
                    <h3>{planName}</h3>
                  </div>
                  <span className={`acc-badge ${isPremium ? 'is-premium' : 'is-free'}`}>
                    {isPremium ? 'ACTIVE' : 'FREE'}
                  </span>
                </div>
                <div className="account-plan-meta">
                  <div><span>Status</span><strong>{subscription?.statusLabel || (isPremium ? 'Active' : 'Free Tier')}</strong></div>
                  <div><span>Expiry</span><strong>{subscription?.expiryDate ? formatDateShort(subscription.expiryDate) : 'No expiry'}</strong></div>
                  <div><span>Days Left</span><strong>{isPremium ? `${subscription?.remainingDays ?? 0} days` : '—'}</strong></div>
                </div>
                <div className="account-plan-actions">
                  <button
                    type="button"
                    className="primary account-sm-btn"
                    onClick={() => { onClose?.(); onOpenPlans?.(); }}
                  >
                    {isPremium ? 'Manage / Renew Plan' : '★ Upgrade to Premium'}
                  </button>
                  <button
                    type="button"
                    className="secondary account-sm-btn"
                    onClick={() => { onClose?.(); onOpenPaymentHistory?.(); }}
                  >
                    Payment History
                  </button>
                </div>
              </div>

              <div className="account-card">
                <div className="account-card-head">
                  <div>
                    <div className="eyebrow">EXAM HISTORY &amp; PDFS</div>
                    <h3>Results ({examHistory.length})</h3>
                  </div>
                  {latestAttempt && (
                    <button
                      type="button"
                      className="action-outline-accent account-mini-btn"
                      disabled={downloadingPdf}
                      onClick={() => onDownloadAttemptPdf?.(latestAttempt)}
                    >
                      {downloadingPdf ? 'Preparing…' : '⤓ Latest PDF'}
                    </button>
                  )}
                </div>

                {Boolean(student.avatarUrl) && (
                  <label className={`pdf-photo-optin account-pdf-optin${includePhotoInPdf ? ' is-checked' : ''}`}>
                    <input
                      type="checkbox"
                      checked={includePhotoInPdf}
                      onChange={e => onToggleIncludePhoto?.(e.target.checked)}
                    />
                    <span>Include my profile photo in Result PDF</span>
                  </label>
                )}

                {examHistory.length === 0 ? (
                  <div className="account-empty">
                    <p>You haven&apos;t completed an exam yet. Take a quick test to unlock downloadable Result PDFs!</p>
                    <button
                      type="button"
                      className="primary account-sm-btn"
                      onClick={() => { onClose?.(); onOpenPractice?.(); }}
                    >
                      Start Practicing →
                    </button>
                  </div>
                ) : (
                  <div className="account-history-list">
                    {examHistory.map((item, idx) => (
                      <div key={item.attemptId || idx} className="account-history-row">
                        <div className="account-history-info">
                          <strong>{item.examName || `${item.subject || 'Exam'} Test`}</strong>
                          <span>
                            {item.classNumber ? `Class ${item.classNumber} · ` : ''}
                            {item.marksObtained ?? 0}/{item.totalMarks ?? 0} marks · {Math.round(Number(item.percentage ?? 0))}%
                            {item.submittedAt ? ` · ${formatDateShort(item.submittedAt)}` : ''}
                          </span>
                        </div>
                        <div className="account-history-btns">
                          <button
                            type="button"
                            className="account-mini-btn"
                            onClick={() => { onClose?.(); onReviewAttempt?.(item); }}
                          >
                            Review
                          </button>
                          <button
                            type="button"
                            className="account-mini-btn is-accent"
                            disabled={downloadingPdf}
                            onClick={() => onDownloadAttemptPdf?.(item)}
                          >
                            ⤓ PDF
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="account-stack">
              <div className="account-card">
                <div className="account-card-head">
                  <div>
                    <div className="eyebrow">CONTACT &amp; LOGIN ID</div>
                    <h3>Change Email ID / Mobile Number</h3>
                  </div>
                </div>
                {contactMsg && <div className="account-notice is-ok">{contactMsg}</div>}
                {contactErr && <div className="account-notice is-err">{contactErr}</div>}

                <form className="account-form" onSubmit={handleSaveContact}>
                  <label>
                    <span>Email ID</span>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={e => setContactForm(f => ({ ...f, email: e.target.value }))}
                      placeholder="you@example.com"
                    />
                  </label>
                  <label>
                    <span>Mobile Number (10 digits)</span>
                    <input
                      type="tel"
                      value={contactForm.mobile}
                      onChange={e => setContactForm(f => ({ ...f, mobile: e.target.value }))}
                      placeholder="e.g. 9876543210"
                    />
                  </label>
                  {emailChanged && student.hasPassword && (
                    <label>
                      <span>Current Password (required to change email)</span>
                      <input
                        type="password"
                        required
                        value={contactForm.currentPassword}
                        onChange={e => setContactForm(f => ({ ...f, currentPassword: e.target.value }))}
                        placeholder="Enter current password"
                      />
                    </label>
                  )}
                  <button type="submit" className="primary account-submit-btn" disabled={contactBusy}>
                    {contactBusy ? 'Updating…' : 'Update Email & Mobile'}
                  </button>
                </form>
              </div>

              <div className="account-card">
                <div className="account-card-head">
                  <div>
                    <div className="eyebrow">ACCOUNT PASSWORD</div>
                    <h3>{student.hasPassword ? 'Change Password' : 'Set a Password'}</h3>
                  </div>
                  <button
                    type="button"
                    className="account-mini-btn"
                    onClick={() => setShowPw(v => !v)}
                  >
                    {showPw ? 'Hide' : 'Show'}
                  </button>
                </div>
                {!student.hasPassword && (
                  <p className="muted small" style={{ margin: '0 0 10px' }}>
                    You signed in via Google. Add a password below if you also want to log in using Email &amp; Password.
                  </p>
                )}
                {pwMsg && <div className="account-notice is-ok">{pwMsg}</div>}
                {pwErr && <div className="account-notice is-err">{pwErr}</div>}

                <form className="account-form" onSubmit={handleSavePassword}>
                  {student.hasPassword && (
                    <label>
                      <span>Current Password</span>
                      <input
                        type={showPw ? 'text' : 'password'}
                        required
                        value={pwForm.currentPassword}
                        onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                        placeholder="Enter current password"
                      />
                    </label>
                  )}
                  <label>
                    <span>New Password (min 6 characters)</span>
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={pwForm.newPassword}
                      onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                      placeholder="Create a strong password"
                    />
                  </label>
                  <label>
                    <span>Confirm New Password</span>
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={pwForm.confirmPassword}
                      onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
                      placeholder="Re-enter new password"
                    />
                  </label>
                  <button type="submit" className="primary account-submit-btn" disabled={pwBusy}>
                    {pwBusy ? 'Updating…' : (student.hasPassword ? 'Change Password' : 'Save Password')}
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="account-stack">
              <div className="account-card">
                <div className="account-card-head">
                  <div>
                    <div className="eyebrow">WE VALUE YOUR VOICE</div>
                    <h3>Rate Us &amp; Send Feedback</h3>
                  </div>
                </div>
                {fbMsg && <div className="account-notice is-ok">{fbMsg}</div>}
                {fbErr && <div className="account-notice is-err">{fbErr}</div>}

                <form className="account-form" onSubmit={handleSubmitFeedback}>
                  <div>
                    <span className="account-field-label">Tap stars to rate OlympIQ</span>
                    <div className="account-star-row" role="radiogroup" aria-label="Rate OlympIQ from 1 to 5 stars">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          className={`account-star-btn${star <= rating ? ' is-filled' : ''}`}
                          onClick={() => setRating(star)}
                          aria-label={`${star} star${star > 1 ? 's' : ''}`}
                          aria-checked={rating === star}
                          role="radio"
                        >
                          {star <= rating ? '★' : '☆'}
                        </button>
                      ))}
                      <span className="account-rating-caption">{RATING_LABELS[rating]}</span>
                    </div>
                  </div>

                  <div>
                    <span className="account-field-label">Topic</span>
                    <div className="account-cat-pills">
                      {FEEDBACK_CATEGORIES.map(cat => (
                        <button
                          key={cat.id}
                          type="button"
                          className={`account-cat-pill${fbCategory === cat.id ? ' is-active' : ''}`}
                          onClick={() => setFbCategory(cat.id)}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label>
                    <span>Your Feedback / Suggestion</span>
                    <textarea
                      rows={4}
                      value={fbMessage}
                      onChange={e => setFbMessage(e.target.value)}
                      placeholder="Tell us what you liked or what features you want next…"
                    />
                  </label>
                  <button type="submit" className="primary account-submit-btn" disabled={fbBusy}>
                    {fbBusy ? 'Submitting…' : 'Submit Rating & Feedback →'}
                  </button>
                </form>
              </div>

              {fbHistory.length > 0 && (
                <div className="account-card">
                  <div className="account-card-head">
                    <div>
                      <div className="eyebrow">SUBMITTED BY YOU</div>
                      <h3>Recent Feedback ({fbHistory.length})</h3>
                    </div>
                  </div>
                  <div className="account-fb-list">
                    {fbHistory.map(item => (
                      <div key={item.feedbackId} className="account-fb-item">
                        <div className="account-fb-top">
                          <span className="account-fb-stars">{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</span>
                          <span className="account-fb-date">{formatDateShort(item.createdAt)}</span>
                        </div>
                        {item.message && <p>{item.message}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="account-drawer-footer">
          <span className="account-footer-note">Signed in as <b>{student.name?.split(' ')[0] || 'Student'}</b></span>
          <button
            type="button"
            className="account-logout-btn"
            onClick={() => { onClose?.(); onLogout?.(); }}
          >
            Logout
          </button>
        </div>
      </aside>
    </div>
  );

  if (typeof document === 'undefined') return drawerNode;
  return createPortal(drawerNode, document.body);
}
