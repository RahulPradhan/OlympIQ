import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './dashboard.css';
import pencilFlight from './assets/flying-pencil-kids-transparent.webp';
import pencilFlightLight from './assets/flying-pencil-kids-light.webp';
import olympIqLogo from './assets/logo.png';
import { downloadResultPdf, preloadLogoDataUrl } from './resultPdf.js';
import {
  MembershipSummaryCard,
  PremiumUpgradeGate,
  SubscriptionPlansPage,
  PaymentHistoryModal,
  AdminSubscriptionModal
} from './SubscriptionViews.jsx';
import { AdminPortal } from './AdminPortal.jsx';
import { AccountDrawer } from './AccountDrawer.jsx';
import {
  PortalTopNav,
  ScrollTopFab,
  HomeHeroBanner,
  PortalHomeHero,
  AboutPage,
  SofGuidePage,
  PrepGuidePage,
  TopicPracticePage,
  MockTestPage,
  PreviousYearPage,
  PracticeHubPage,
  PerformancePage,
  ParentPage,
  PortalFooter,
  NavIcon
} from './PortalNavPages.jsx';

function nextOptionAnswerValue(currentValue, letter, questionType) {
  if (questionType === 'multi_mcq') {
    const set = new Set(String(currentValue || '').split(',').map(s => s.trim()).filter(Boolean));
    if (set.has(letter)) set.delete(letter);
    else set.add(letter);
    return Array.from(set).sort().join(',');
  }
  return letter;
}

function isLetterSelected(answerValue, letter) {
  return String(answerValue || '').split(',').map(s => s.trim()).includes(letter);
}


// const API = import.meta.env.VITE_API_BASE || '/api';
const API = '/api';
const LETTERS = ['A', 'B', 'C', 'D'];
const CLASS_LOAD_MAX_ATTEMPTS = 3;
const HEADER_IDLE_REVEAL_MS = 2200;
const RAINBOW_HOVER_SELECTOR = '.auth-layout, .content, .landing-card, .guest-selection, .guest-page .question-card, .guest-page .result-card';
const CONFETTI_COLORS = ['#e85d4a', '#f4c542', '#4b9fe1', '#49b583', '#cf4e88', '#8e6bd1', '#f18b3b'];
const NAV_RETURN_LABELS = {
  home: 'Home',
  about: 'About',
  'sof-guide': 'SOF Guide',
  'prep-guide': 'Prep Guide',
  'practice-hub': 'Practice',
  'topic-practice': 'Topic Practice',
  'mock-test': 'Mock Tests',
  'previous-year': 'Previous Year',
  performance: 'Performance',
  parent: 'Parent'
};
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

function buildFallbackAnalytics(result, fallback = {}) {
  if (result?.analytics) return result.analytics;
  if (!result) return null;
  const totalQuestions = Number(result.totalQuestions ?? fallback.totalQuestions ?? 0);
  const attempted = Number(result.attempted ?? 0);
  const correct = Number(result.correct ?? 0);
  const wrong = Number(result.wrong ?? Math.max(0, attempted - correct));
  const unattempted = Number(result.unattempted ?? Math.max(0, totalQuestions - attempted));
  const marksObtained = Number(result.marksObtained ?? 0);
  const totalMarks = Number(result.totalMarks ?? 0);
  const overallPercentage = Number(result.percentage ?? (totalMarks ? (marksObtained / totalMarks) * 100 : 0));
  const accuracy = attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0;
  const correctAnswerRate = totalQuestions > 0 ? Number(((correct / totalQuestions) * 100).toFixed(1)) : 0;
  const timeSeconds = result.timeTakenSeconds ?? fallback.timeTakenSeconds;
  const avgTimePerQuestionSeconds = Number.isFinite(Number(timeSeconds)) && Number(timeSeconds) >= 0 && totalQuestions > 0
    ? Number((Number(timeSeconds) / totalQuestions).toFixed(1))
    : null;
  const subjectName = String(result.subject || fallback.subject || '').trim();
  const subjectPerformance = subjectName ? [{
    name: subjectName,
    totalQuestions,
    attempted,
    correct,
    wrong,
    unattempted,
    marksObtained,
    totalMarks,
    percentage: Number(overallPercentage.toFixed(1)),
    accuracy,
    correctAnswerRate
  }] : [];
  return {
    overallPercentage: Number(overallPercentage.toFixed(1)),
    accuracy,
    correctAnswerRate,
    avgTimePerQuestionSeconds,
    avgTimePerQuestion: formatAverageSeconds(avgTimePerQuestionSeconds),
    totalQuestions,
    attempted,
    correct,
    wrong,
    unattempted,
    marksObtained,
    totalMarks,
    subjectPerformance,
    chapterPerformance: []
  };
}

function formatTestDate(submittedAt, preformatted) {
  if (preformatted) return preformatted;
  const date = submittedAt ? new Date(submittedAt) : new Date();
  if (Number.isNaN(date.getTime())) return 'Today';
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(date);
}

function resolvePerformance(percentage, config = DEFAULT_PERFORMANCE_CONFIG) {
  const list = Array.isArray(config?.thresholds) && config.thresholds.length
    ? [...config.thresholds].sort((a, b) => Number(b.minPercentage) - Number(a.minPercentage))
    : DEFAULT_PERFORMANCE_CONFIG.thresholds;
  const match = list.find(item => Number(percentage) >= Number(item.minPercentage)) || list[list.length - 1];
  return {
    label: match?.label || 'Keep Practicing',
    message: match?.message || 'Great effort for trying! Every practice helps you learn and grow.'
  };
}

function performanceTone(percentage) {
  if (percentage >= 90) return 'excellent';
  if (percentage >= 75) return 'very-good';
  if (percentage >= 60) return 'good';
  if (percentage >= 40) return 'practice';
  return 'growing';
}

function useModalEscape(open, onClose, disabled = false) {
  useEffect(() => {
    if (!open || disabled) return;
    const handleKey = event => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose, disabled]);
}

function useExamCountdown({ active, remainingSeconds, deadlineRef, onExpire }) {
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (!active) return;
    if (deadlineRef.current === null) {
      deadlineRef.current = Date.now() + remainingSeconds * 1000;
    }
    const tick = () => {
      const remainingMs = deadlineRef.current - Date.now();
      if (remainingMs <= 0) {
        onExpireRef.current?.();
        return true;
      }
      const nextSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
      onExpireRef.current?.({ tickSeconds: nextSeconds });
      return false;
    };
    if (tick()) return;
    const interval = setInterval(() => {
      if (tick()) clearInterval(interval);
    }, 250);
    return () => clearInterval(interval);
  }, [active]);
}

function AppFooter({ embedded = true, onNavigate, onOpenAdmin, onOpenAdminSubscriptions, onOpenAdminPortal }) {
  return <PortalFooter
    embedded={embedded}
    onNavigate={onNavigate}
    onOpenAdmin={onOpenAdmin}
    onOpenAdminSubscriptions={onOpenAdminSubscriptions}
    onOpenAdminPortal={onOpenAdminPortal}
  />;
}

function InlineLoader({ text = 'Loading…' }) {
  return <div className="inline-loader" role="status" aria-live="polite">
    <span className="loading-spinner sm" aria-hidden="true" />
    <span>{text}</span>
  </div>;
}

function DataLoaderCard({ title = 'Loading…', subtitle = 'Please wait while we fetch your latest data.' }) {
  return <div className="data-loader-card" role="status" aria-live="polite">
    <div className="data-loader-head">
      <span className="loading-spinner md" aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <span>{subtitle}</span>
      </div>
    </div>
    <div className="loader-skeleton-grid" aria-hidden="true">
      {[0, 1, 2].map(idx => (
        <div className="loader-skeleton-card" key={idx}>
          <span className="skeleton-bar w-40" />
          <span className="skeleton-bar h-lg w-85" />
          <span className="skeleton-bar w-65" />
        </div>
      ))}
    </div>
  </div>;
}

function ActionLoaderOverlay({ open, title = 'Loading…', subtitle = 'Please wait a moment…', branded = false }) {
  if (!open) return null;
  const node = branded ? (
    <div className="action-loader-overlay is-branded" role="status" aria-live="assertive" aria-busy="true">
      <div className="action-loader-box is-branded-pdf">
        <div className="pdf-loader-emblem" aria-hidden="true">
          <span className="pdf-loader-ring" />
          <span className="pdf-loader-ring-gold" />
          <img src={olympIqLogo} alt="" className="pdf-loader-logo" />
        </div>
        <div className="pdf-loader-copy">
          <div className="pdf-loader-brand"><strong>Olymp</strong><span>IQ</span></div>
          <strong className="pdf-loader-title">{title}</strong>
          <span className="pdf-loader-sub">{subtitle}</span>
          <div className="pdf-loader-bar" aria-hidden="true"><i /></div>
        </div>
      </div>
    </div>
  ) : (
    <div className="action-loader-overlay" role="status" aria-live="assertive" aria-busy="true">
      <div className="action-loader-box">
        <span className="loading-spinner md" aria-hidden="true" />
        <div>
          <strong>{title}</strong>
          <span>{subtitle}</span>
        </div>
      </div>
    </div>
  );
  if (typeof document === 'undefined') return node;
  return createPortal(node, document.body);
}

function ExamQuestionPalette({ total, currentIndex, answers, flagged = {}, onSelect, onFinishRequest = null }) {
  const isAnswered = idx => Boolean(String(answers?.[idx] ?? '').trim());
  const answeredCount = Array.from({ length: total }, (_, idx) => idx).filter(isAnswered).length;
  const flaggedCount = Array.from({ length: total }, (_, idx) => idx).filter(idx => Boolean(flagged?.[idx])).length;
  return <aside className="exam-palette-card" aria-label="Question navigator">
    <div className="exam-palette-head">
      <div>
        <div className="eyebrow">NAVIGATOR</div>
        <strong>Question Palette</strong>
      </div>
      <span className="exam-palette-count">{answeredCount}/{total}</span>
    </div>
    <div className="exam-palette-legend">
      <span><i className="dot done" />Answered ({answeredCount})</span>
      <span><i className="dot flagged" />Review ({flaggedCount})</span>
      <span><i className="dot pending" />Unattempted ({Math.max(0, total - answeredCount)})</span>
    </div>
    <div className="question-dots exam-palette-grid">
      {Array.from({ length: total }, (_, idx) => {
        const done = isAnswered(idx);
        const isFlagged = Boolean(flagged?.[idx]);
        return (
          <button
            type="button"
            key={idx}
            className={`${currentIndex === idx ? 'active' : ''} ${done ? 'done' : 'unattempted'} ${isFlagged ? 'flagged' : ''}`}
            onClick={() => onSelect(idx)}
            aria-label={`Question ${idx + 1}, ${done ? 'answered' : 'unattempted'}${isFlagged ? ', marked for review' : ''}`}
            aria-current={currentIndex === idx ? 'step' : undefined}
          >
            {idx + 1}
          </button>
        );
      })}
    </div>
    {onFinishRequest && (
      <button type="button" className="exam-palette-finish-btn" onClick={onFinishRequest}>
        Finish &amp; Submit Exam →
      </button>
    )}
  </aside>;
}

function useExamSpeech({ active, text }) {
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

  const stop = () => {
    if (!supported) return;
    try { window.speechSynthesis.cancel(); } catch {}
    setSpeaking(false);
  };

  useEffect(() => {
    stop();
    return () => stop();
  }, [active, text]);

  function toggle() {
    if (!supported || !text) return;
    if (speaking) {
      stop();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices?.() || [];
      const preferredVoice = voices.find(v => /en[-_]IN/i.test(v.lang))
        || voices.find(v => /en[-_](GB|US)/i.test(v.lang))
        || voices.find(v => /^en/i.test(v.lang));
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.lang = preferredVoice?.lang || 'en-IN';
      utterance.rate = 0.94;
      utterance.pitch = 1.03;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeaking(false);
    }
  }

  return { supported, speaking, toggle, stop };
}

function useExamKeyboardShortcuts({ active, blocked = false, questionCount = 0, index, setIndex, onSelectLetter, onToggleFlag }) {
  const handlersRef = useRef({});
  handlersRef.current = { questionCount, index, setIndex, onSelectLetter, onToggleFlag };

  useEffect(() => {
    if (!active || blocked || !questionCount) return undefined;
    const handleKeyDown = event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      }
      const { questionCount: total, index: curIdx, setIndex: goIdx, onSelectLetter: pickLetter, onToggleFlag: toggleFlag } = handlersRef.current;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goIdx(v => Math.max(0, v - 1));
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goIdx(v => Math.min(total - 1, v + 1));
        return;
      }
      const lower = event.key.toLowerCase();
      if (lower === 'r') {
        event.preventDefault();
        toggleFlag?.(curIdx);
        return;
      }
      const letterMap = { a: 'A', b: 'B', c: 'C', d: 'D', '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      const chosen = letterMap[lower];
      if (chosen) {
        event.preventDefault();
        pickLetter?.(chosen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, blocked, questionCount]);
}

function ExamQuestionUtilityBar({ speechSupported, speaking, onToggleSpeech, isFlagged, onToggleFlag, hasAnswer, onClearAnswer }) {
  return (
    <div className="exam-question-tools">
      <div className="exam-question-tools-left">
        {speechSupported && (
          <button
            type="button"
            className={`exam-tool-pill${speaking ? ' is-speaking' : ''}`}
            onClick={onToggleSpeech}
          >
            <span aria-hidden="true">{speaking ? '🔇' : '🔊'}</span>
            <span>{speaking ? 'Stop Voice' : 'Read Question'}</span>
          </button>
        )}
        <button
          type="button"
          className={`exam-tool-pill is-flag${isFlagged ? ' is-active' : ''}`}
          onClick={onToggleFlag}
          aria-pressed={isFlagged}
        >
          <span aria-hidden="true">{isFlagged ? '⚑' : '⚐'}</span>
          <span>{isFlagged ? 'Marked for Review' : 'Mark for Review'}</span>
        </button>
        <button
          type="button"
          className="exam-tool-pill is-clear"
          disabled={!hasAnswer}
          onClick={onClearAnswer}
        >
          <span aria-hidden="true">✕</span>
          <span>Clear Answer</span>
        </button>
      </div>
      <span className="exam-shortcut-hint" aria-hidden="true">Keys: A–D · ←/→ · R</span>
    </div>
  );
}

function ExamSubmitConfirmModal({ open, busy = false, total = 0, answeredCount = 0, flaggedCount = 0, onClose, onConfirm }) {
  if (!open) return null;
  const unattemptedCount = Math.max(0, total - answeredCount);
  return (
    <div className="modal-backdrop" role="presentation" onClick={() => { if (!busy) onClose?.(); }}>
      <div
        className="modal-card exam-submit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-submit-modal-title"
        onClick={event => event.stopPropagation()}
      >
        <div className="eyebrow">FINAL CHECK</div>
        <h3 id="exam-submit-modal-title">Ready to submit your exam?</h3>
        <div className="exam-submit-stats">
          <div className="exam-submit-stat is-done">
            <strong>{answeredCount}</strong>
            <span>Answered</span>
          </div>
          <div className={`exam-submit-stat${unattemptedCount > 0 ? ' is-warn' : ''}`}>
            <strong>{unattemptedCount}</strong>
            <span>Unattempted</span>
          </div>
          <div className={`exam-submit-stat${flaggedCount > 0 ? ' is-flag' : ''}`}>
            <strong>{flaggedCount}</strong>
            <span>For Review</span>
          </div>
        </div>
        {(unattemptedCount > 0 || flaggedCount > 0) ? (
          <p className="exam-submit-note is-warn">
            You still have {unattemptedCount > 0 ? `${unattemptedCount} unattempted` : ''}
            {unattemptedCount > 0 && flaggedCount > 0 ? ' and ' : ''}
            {flaggedCount > 0 ? `${flaggedCount} marked for review` : ''} question(s). Remember, unanswered questions earn 0 marks!
          </p>
        ) : (
          <p className="exam-submit-note">All {total} questions answered cleanly. Submit now to see your detailed score &amp; explanations.</p>
        )}
        <div className="exam-submit-actions">
          <button type="button" className="secondary" disabled={busy} onClick={onClose}>
            Review Questions
          </button>
          <button type="button" className="primary" disabled={busy} onClick={onConfirm}>
            {busy ? 'Submitting…' : 'Submit Exam →'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ResultSummaryCard({ result, fallback = {}, performanceConfig = DEFAULT_PERFORMANCE_CONFIG }) {
  const percentage = Number(result?.percentage ?? 0);
  const resolved = resolvePerformance(percentage, performanceConfig);
  const performanceLabel = result?.performanceLabel || resolved.label;
  const performanceMessage = result?.performanceMessage || resolved.message;
  const tone = performanceTone(percentage);

  const studentName = result?.studentName || fallback.studentName || 'Student';
  const subject = result?.subject || fallback.subject || '—';
  const classValue = result?.classNumber ?? fallback.classNumber;
  const classLabel = classValue ? `Class ${classValue}` : '—';
  const examName = result?.examName || fallback.examName || (subject !== '—' ? `${subject} Exam` : 'Exam');
  const testDate = formatTestDate(result?.submittedAt, result?.testDate);
  const marksObtained = result?.marksObtained ?? 0;
  const totalMarks = result?.totalMarks ?? 0;
  const correct = result?.correct ?? 0;
  const attempted = result?.attempted ?? 0;
  const totalQuestions = result?.totalQuestions ?? fallback.totalQuestions ?? attempted;
  const wrong = result?.wrong ?? Math.max(0, attempted - correct);
  const unattempted = result?.unattempted ?? Math.max(0, totalQuestions - attempted);
  const timeTakenSeconds = Number(result?.timeTakenSeconds ?? fallback.timeTakenSeconds ?? 0);
  const timeTaken = result?.timeTaken || formatDuration(result?.timeTakenSeconds ?? fallback.timeTakenSeconds);

  const earnedBadges = [];
  if (percentage >= 90) earnedBadges.push({ icon: '🏆', label: 'Gold Champion', tone: 'gold' });
  else if (percentage >= 75) earnedBadges.push({ icon: '🎯', label: 'Sharp Shooter', tone: 'teal' });
  else if (percentage >= 60) earnedBadges.push({ icon: '⚡', label: 'Rising Star', tone: 'blue' });
  if (totalQuestions > 0 && unattempted === 0) earnedBadges.push({ icon: '✅', label: '100% Attempted', tone: 'emerald' });
  if (timeTakenSeconds > 0 && totalQuestions > 0 && (timeTakenSeconds / totalQuestions) <= 35 && percentage >= 60) {
    earnedBadges.push({ icon: '🚀', label: 'Speed Star', tone: 'violet' });
  }
  if (attempted > 0 && earnedBadges.length === 0) {
    earnedBadges.push({ icon: '🌟', label: 'First Steps', tone: 'blue' });
  }

  const examDetails = [
    { label: 'Student Name', value: studentName },
    { label: 'Exam Name', value: examName },
    { label: 'Class', value: classLabel },
    { label: 'Subject', value: subject },
    { label: 'Test Date', value: testDate },
    { label: 'Time Taken', value: timeTaken }
  ];

  const breakdownItems = [
    { label: 'Marks Obtained', value: marksObtained, tone: 'accent' },
    { label: 'Total Marks', value: totalMarks },
    { label: 'Percentage', value: `${percentage}%`, tone: 'accent' },
    { label: 'Correct Answers', value: correct, tone: 'positive' },
    { label: 'Wrong Answers', value: wrong, tone: 'warm' },
    { label: 'Unattempted Questions', value: unattempted, tone: 'neutral' },
    { label: 'Total Attempted Questions', value: attempted }
  ];

  return <div className="result-card result-summary-card">
    <div className="result-hero">
      <div className={`grade result-performance-badge tone-${tone}`}>{performanceLabel}</div>
      <p className="result-performance-message">{performanceMessage}</p>
      <div className="score">{marksObtained}<span> / {totalMarks}</span></div>
      <div className="result-score-subrow">
        <span className="muted result-score-caption">Marks Obtained out of Total Marks</span>
        <span className={`result-percent-pill tone-${tone}`}>{percentage}% Score</span>
      </div>
      {earnedBadges.length > 0 && (
        <div className="result-badges-strip" aria-label="Earned badges">
          {earnedBadges.map(badge => (
            <span key={badge.label} className={`result-earned-badge tone-${badge.tone}`}>
              <span aria-hidden="true">{badge.icon}</span>
              <span>{badge.label}</span>
            </span>
          ))}
        </div>
      )}
    </div>

    <div className="result-section">
      <div className="result-section-title">Exam Details</div>
      <div className="result-meta-grid">
        {examDetails.map(item => <div className="result-meta-item" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>)}
      </div>
    </div>

    <div className="result-section">
      <div className="result-section-title">Score &amp; Question Summary</div>
      <div className="result-breakdown-grid">
        {breakdownItems.map(item => <div className={`result-breakdown-item${item.tone ? ` is-${item.tone}` : ''}`} key={item.label}>
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </div>)}
      </div>
    </div>
  </div>;
}

function useInViewProgress(resetKey) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    return typeof IntersectionObserver === 'undefined';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    setVisible(false);
    const node = ref.current;
    if (!node) return;

    let timerId = 0;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          // Small delay so initial 0% width/offset paints before transitioning to target
          timerId = window.setTimeout(() => setVisible(true), 60);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(node);
    return () => {
      window.clearTimeout(timerId);
      observer.disconnect();
    };
  }, [resetKey]);

  return [ref, visible];
}

function BreakdownProgressList({ title, items, resetKey }) {
  const [groupRef, isVisible] = useInViewProgress(resetKey);
  if (!Array.isArray(items) || !items.length) return null;
  return <div className="analytics-group" ref={groupRef}>
    <div className="analytics-group-head">
      <h3>{title}</h3>
      <span>{items.length} {items.length === 1 ? 'area' : 'areas'}</span>
    </div>
    <div className="analytics-bars-list">
      {items.map((item, idx) => {
        const pct = Math.max(0, Math.min(100, Number(item.percentage ?? 0)));
        const barTone = pct >= 75 ? 'is-high' : pct >= 50 ? 'is-mid' : 'is-practice';
        return <div className="analytics-bar-row" key={item.name}>
          <div className="analytics-bar-top">
            <div className="analytics-bar-name">
              <strong>{item.name}</strong>
              {item.exams ? <small>{item.exams} {item.exams === 1 ? 'exam' : 'exams'}</small> : null}
            </div>
            <div className="analytics-bar-values">
              <span>{item.marksObtained} / {item.totalMarks} marks</span>
              <strong>{pct}%</strong>
            </div>
          </div>
          <div className="analytics-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${item.name} score percentage`}>
            <div
              className={`analytics-fill ${barTone}`}
              style={{
                width: `${isVisible ? pct : 0}%`,
                transitionDelay: `${Math.min(idx * 70, 350)}ms`
              }}
            />
          </div>
          <div className="analytics-bar-meta">
            <span>Accuracy: <strong>{item.accuracy}%</strong></span>
            <span>Correct Rate: <strong>{item.correctAnswerRate}%</strong></span>
            <span>{item.correct}/{item.totalQuestions} correct</span>
          </div>
        </div>;
      })}
    </div>
  </div>;
}

function subjectVisualIcon(subjectName = '') {
  const s = String(subjectName).toLowerCase();
  if (s.includes('math')) return 'layers';
  if (s.includes('science') || s.includes('bio') || s.includes('chem') || s.includes('phys')) return 'sparkles';
  if (s.includes('english') || s.includes('lang') || s.includes('verbal')) return 'topic';
  if (s.includes('reason') || s.includes('logic')) return 'bolt';
  return 'award';
}

function StudentTrophyRoom({ examHistory = [], bookmarkCount = 0 }) {
  const totalExams = examHistory.length;
  const bestPct = examHistory.reduce((m, item) => Math.max(m, Number(item?.percentage || 0)), 0);
  const totalMarks = examHistory.reduce((s, item) => s + Number(item?.marksObtained || 0), 0);
  const distinctSubjects = new Set(
    examHistory.map(item => String(item?.subject || '').trim()).filter(Boolean)
  ).size;
  const hasFastExam = examHistory.some(item => {
    const q = Number(item?.totalQuestions || 0);
    const t = Number(item?.timeTakenSeconds);
    return q > 0 && Number.isFinite(t) && t > 0 && (t / q) <= 45;
  });

  const badges = [
    {
      id: 'first-steps',
      icon: 'play',
      tone: 'blue',
      title: 'First Steps',
      desc: 'Finish your 1st Olympiad test',
      unlocked: totalExams >= 1,
      progress: `${Math.min(totalExams, 1)}/1 exam`
    },
    {
      id: 'sharp-shooter',
      icon: 'practice',
      tone: 'teal',
      title: 'Sharp Shooter',
      desc: 'Score 80%+ on any mock test',
      unlocked: bestPct >= 80,
      progress: bestPct >= 80 ? `${bestPct}% best` : `${bestPct}% / 80%`
    },
    {
      id: 'speed-star',
      icon: 'bolt',
      tone: 'orange',
      title: 'Speed Star',
      desc: 'Average ≤ 45s per question',
      unlocked: hasFastExam,
      progress: hasFastExam ? 'Fast solver!' : 'Timed quiz goal'
    },
    {
      id: 'bookworm',
      icon: 'bookmark',
      tone: 'purple',
      title: 'Curious Collector',
      desc: 'Bookmark 3 tricky questions',
      unlocked: bookmarkCount >= 3,
      progress: `${Math.min(bookmarkCount, 3)}/3 saved`
    },
    {
      id: 'explorer',
      icon: 'layers',
      tone: 'teal',
      title: 'Quiz Explorer',
      desc: 'Try 2+ subjects or 5 exams',
      unlocked: distinctSubjects >= 2 || totalExams >= 5,
      progress: `${totalExams} exams · ${distinctSubjects} subj`
    },
    {
      id: 'gold-champion',
      icon: 'award',
      tone: 'orange',
      title: 'Gold Champion',
      desc: 'Score 90%+ (Excellent grade)',
      unlocked: bestPct >= 90,
      progress: bestPct >= 90 ? `${bestPct}% best!` : `${bestPct}% / 90%`
    }
  ];

  const unlockedCount = badges.filter(b => b.unlocked).length;

  return (
    <section className="trophy-room-card" aria-label="OlympIQ Trophy Room">
      <div className="trophy-room-head">
        <div className="section-head-lead">
          <span className="perf-head-icon tone-orange"><NavIcon name="plans" size={18} /></span>
          <div>
            <div className="eyebrow">OLYMPIQ TROPHY ROOM</div>
            <h2>Your Badges &amp; Milestones</h2>
          </div>
        </div>
        <div className="trophy-summary-pills">
          <span className="trophy-stat-pill tone-gold">
            <NavIcon name="award" size={13} />
            <span>{unlockedCount} / {badges.length} Unlocked</span>
          </span>
          <span className="trophy-stat-pill tone-blue">
            <NavIcon name="sparkles" size={13} />
            <span>{totalMarks} Total Stars</span>
          </span>
        </div>
      </div>

      <div className="trophy-badges-grid">
        {badges.map(b => (
          <article key={b.id} className={`trophy-badge-card tone-${b.tone}${b.unlocked ? ' is-unlocked' : ' is-locked'}`}>
            <span className="trophy-badge-icon"><NavIcon name={b.icon} size={20} /></span>
            <div className="trophy-badge-body">
              <strong>{b.title}</strong>
              <p>{b.desc}</p>
              <span className="trophy-badge-status">
                {b.unlocked ? '✓ Unlocked' : b.progress}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function PerformanceAnalysisSection({ analytics, subtitle = 'Exam performance insights' }) {
  const analyticsKey = analytics
    ? `${analytics.overallPercentage ?? ''}-${analytics.totalQuestions ?? ''}-${analytics.marksObtained ?? ''}-${subtitle}`
    : '';
  const [kpiRef, kpiVisible] = useInViewProgress(analyticsKey);
  const [distRef, distVisible] = useInViewProgress(analyticsKey);

  if (!analytics) return null;

  const overallPct = Math.max(0, Math.min(100, Number(analytics.overallPercentage ?? 0)));
  const accuracy = Math.max(0, Math.min(100, Number(analytics.accuracy ?? 0)));
  const correctRate = Math.max(0, Math.min(100, Number(analytics.correctAnswerRate ?? 0)));
  const totalQ = Number(analytics.totalQuestions ?? 0);
  const correct = Number(analytics.correct ?? 0);
  const wrong = Number(analytics.wrong ?? 0);
  const unattempted = Number(analytics.unattempted ?? 0);
  const attempted = Number(analytics.attempted ?? 0);
  const avgTime = analytics.avgTimePerQuestion || formatAverageSeconds(analytics.avgTimePerQuestionSeconds);

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = kpiVisible ? ringCircumference * (1 - overallPct / 100) : ringCircumference;

  const correctShare = totalQ > 0 ? (correct / totalQ) * 100 : 0;
  const wrongShare = totalQ > 0 ? (wrong / totalQ) * 100 : 0;
  const unattemptedShare = totalQ > 0 ? Math.max(0, 100 - correctShare - wrongShare) : 0;

  const subjectItems = Array.isArray(analytics.subjectPerformance)
    ? analytics.subjectPerformance.filter(item => item && String(item.name || '').trim())
    : [];
  const chapterItems = Array.isArray(analytics.chapterPerformance)
    ? analytics.chapterPerformance.filter(item => item && String(item.name || '').trim())
    : [];

  return <section className="performance-analytics" aria-label="Performance Analysis">
    <div className="analytics-header">
      <div className="analytics-header-lead">
        <span className="perf-head-icon tone-teal"><NavIcon name="performance" size={18} /></span>
        <div>
          <div className="eyebrow">PERFORMANCE ANALYSIS</div>
          <h2>How you performed</h2>
        </div>
      </div>
      <span className="analytics-subtitle">{subtitle}</span>
    </div>

    <div className="analytics-kpi-grid" ref={kpiRef}>
      <div className="analytics-kpi-card analytics-ring-card">
        <div className="analytics-ring-wrap" role="img" aria-label={`Overall score ${overallPct} percent, ${analytics.marksObtained ?? 0} out of ${analytics.totalMarks ?? 0} marks`}>
          <svg className="analytics-ring" viewBox="0 0 96 96" aria-hidden="true">
            <circle className="analytics-ring-bg" cx="48" cy="48" r={ringRadius} />
            <circle
              className="analytics-ring-value"
              cx="48"
              cy="48"
              r={ringRadius}
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
            />
          </svg>
          <span className="analytics-ring-center" aria-hidden="true">{overallPct}%</span>
        </div>
        <div className="analytics-kpi-text">
          <span>Overall Percentage</span>
          <strong>{analytics.marksObtained ?? 0} / {analytics.totalMarks ?? 0} marks</strong>
        </div>
      </div>

      <div className="analytics-kpi-card">
        <div className="analytics-kpi-top">
          <span className="kpi-label-with-icon"><span className="kpi-mini-icon tone-green"><NavIcon name="check" size={12} /></span> Accuracy</span>
          <strong>{accuracy}%</strong>
        </div>
        <div className="analytics-track" role="progressbar" aria-valuenow={accuracy} aria-valuemin={0} aria-valuemax={100} aria-label="Accuracy percentage">
          <div className="analytics-fill is-high" style={{ width: `${kpiVisible ? accuracy : 0}%`, transitionDelay: '100ms' }} />
        </div>
        <small>{correct} of {attempted} attempted correct</small>
      </div>

      <div className="analytics-kpi-card">
        <div className="analytics-kpi-top">
          <span className="kpi-label-with-icon"><span className="kpi-mini-icon tone-blue"><NavIcon name="bolt" size={12} /></span> Correct Answer Rate</span>
          <strong>{correctRate}%</strong>
        </div>
        <div className="analytics-track" role="progressbar" aria-valuenow={correctRate} aria-valuemin={0} aria-valuemax={100} aria-label="Correct answer rate percentage">
          <div className="analytics-fill is-accent" style={{ width: `${kpiVisible ? correctRate : 0}%`, transitionDelay: '180ms' }} />
        </div>
        <small>{correct} of {totalQ} total questions</small>
      </div>

      <div className="analytics-kpi-card">
        <div className="analytics-kpi-top">
          <span className="kpi-label-with-icon"><span className="kpi-mini-icon tone-orange"><NavIcon name="mock" size={12} /></span> Average Time Per Question</span>
          <strong>{avgTime}</strong>
        </div>
        <div className="analytics-time-meter">
          <span className="analytics-time-dot" aria-hidden="true"><NavIcon name="mock" size={13} /></span>
          <span>{analytics.avgTimePerQuestionSeconds !== null && analytics.avgTimePerQuestionSeconds !== undefined
            ? `Across ${totalQ} ${totalQ === 1 ? 'question' : 'questions'}`
            : 'Timing data not available'}</span>
        </div>
      </div>
    </div>

    {totalQ > 0 && <div className="analytics-distribution-card" ref={distRef}>
      <div className="analytics-distribution-head">
        <div className="analytics-dist-title">
          <span className="perf-head-icon tone-blue sm"><NavIcon name="layers" size={14} /></span>
          <h3>Question Outcome Breakdown</h3>
        </div>
        <span>{totalQ} {totalQ === 1 ? 'question' : 'questions'}</span>
      </div>
      <div className="analytics-stacked-bar" role="img" aria-label={`${correct} correct, ${wrong} wrong, ${unattempted} unattempted out of ${totalQ} questions`}>
        {correct > 0 && <div className="stacked-seg is-correct" style={{ width: `${distVisible ? correctShare : 0}%` }} title={`Correct: ${correct}`} />}
        {wrong > 0 && <div className="stacked-seg is-wrong" style={{ width: `${distVisible ? wrongShare : 0}%`, transitionDelay: '120ms' }} title={`Wrong: ${wrong}`} />}
        {unattempted > 0 && <div className="stacked-seg is-unattempted" style={{ width: `${distVisible ? unattemptedShare : 0}%`, transitionDelay: '220ms' }} title={`Unattempted: ${unattempted}`} />}
      </div>
      <div className="analytics-legend">
        <span className="legend-item"><i className="dot is-correct" /> Correct: <strong>{correct}</strong> ({correctShare.toFixed(0)}%)</span>
        <span className="legend-item"><i className="dot is-wrong" /> Wrong: <strong>{wrong}</strong> ({wrongShare.toFixed(0)}%)</span>
        <span className="legend-item"><i className="dot is-unattempted" /> Unattempted: <strong>{unattempted}</strong> ({unattemptedShare.toFixed(0)}%)</span>
      </div>
    </div>}

    {(subjectItems.length > 0 || chapterItems.length > 0) && <div className="analytics-groups">
      <BreakdownProgressList title="Subject-wise Performance" items={subjectItems} resetKey={analyticsKey} />
      {chapterItems.length > 0 && <BreakdownProgressList title="Chapter-wise Performance" items={chapterItems} resetKey={analyticsKey} />}
    </div>}
  </section>;
}

function AnswerReviewSection({ review, bookmarkedIds, onToggleBookmark, reviewCommand, emptyFallbackMessage }) {
  const [filter, setFilter] = useState('all');
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());

  const items = (review || []).map((item, idx) => {
    const status = item.status || (item.yourAnswer === 'Not answered' || item.yourAnswer === 'Not attempted' ? 'unattempted' : 'incorrect');
    const statusLabel = item.statusLabel || (status === 'correct' ? 'Correct' : status === 'incorrect' ? 'Incorrect' : 'Unattempted');
    return {
      key: String(item.questionId ?? item.questionNumber ?? idx + 1),
      questionId: String(item.questionId ?? item.questionNumber ?? idx + 1),
      questionNumber: item.questionNumber ?? idx + 1,
      question: item.question,
      options: item.options || null,
      selectedOption: item.selectedOption || null,
      correctOption: item.correctOption || null,
      yourAnswer: item.yourAnswer || 'Not attempted',
      correctAnswer: item.correctAnswer || '',
      status,
      statusLabel,
      explanation: item.explanation || (item.correctAnswer ? `The correct answer is ${item.correctAnswer}.` : 'Review the correct option above.'),
      marksAwarded: item.marksAwarded ?? 0,
      maxMarks: item.maxMarks ?? 1
    };
  });

  useEffect(() => {
    setFilter('all');
    setExpandedKeys(new Set(items.map(item => item.key)));
  }, [review]);

  useEffect(() => {
    if (!reviewCommand?.seq) return;
    setFilter(reviewCommand.filter || 'all');
    if (reviewCommand.expandAll) {
      setExpandedKeys(new Set(items.map(item => item.key)));
    }
  }, [reviewCommand]);

  if (!items.length) {
    if (!emptyFallbackMessage) return null;
    return <section id="answer-review-section" className="answer-review" aria-label="Detailed Answer Review">
      <div className="review-header">
        <div>
          <div className="eyebrow">DETAILED ANSWER REVIEW</div>
          <h2>Question-by-question breakdown</h2>
        </div>
      </div>
      <div className="empty review-empty">{emptyFallbackMessage}</div>
    </section>;
  }

  const isBookmarked = id => Boolean(bookmarkedIds && bookmarkedIds.has(String(id)));

  const counts = {
    all: items.length,
    correct: items.filter(item => item.status === 'correct').length,
    incorrect: items.filter(item => item.status === 'incorrect').length,
    unattempted: items.filter(item => item.status === 'unattempted').length,
    bookmarked: items.filter(item => isBookmarked(item.questionId)).length
  };

  const filters = [
    { id: 'all', label: 'All Questions', count: counts.all },
    { id: 'correct', label: 'Correct Answers', count: counts.correct },
    { id: 'incorrect', label: 'Incorrect Answers', count: counts.incorrect },
    { id: 'unattempted', label: 'Unattempted Questions', count: counts.unattempted },
    ...(bookmarkedIds ? [{ id: 'bookmarked', label: 'Bookmarked', count: counts.bookmarked }] : [])
  ];

  const filteredItems = filter === 'all'
    ? items
    : filter === 'bookmarked'
      ? items.filter(item => isBookmarked(item.questionId))
      : items.filter(item => item.status === filter);
  const allFilteredExpanded = filteredItems.length > 0 && filteredItems.every(item => expandedKeys.has(item.key));

  function toggleQuestion(key) {
    setExpandedKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleAllFiltered() {
    setExpandedKeys(prev => {
      const next = new Set(prev);
      if (allFilteredExpanded) filteredItems.forEach(item => next.delete(item.key));
      else filteredItems.forEach(item => next.add(item.key));
      return next;
    });
  }

  const emptyFilterMessages = {
    correct: 'No correct answers in this attempt yet — reviewing the questions below will help!',
    incorrect: 'No incorrect answers — awesome job!',
    unattempted: 'You attempted every question!',
    bookmarked: 'No bookmarked questions in this exam yet. Click ☆ Bookmark on any question to save it.'
  };

  return <section id="answer-review-section" className="answer-review" aria-label="Detailed Answer Review">
    <div className="review-header">
      <div>
        <div className="eyebrow">DETAILED ANSWER REVIEW</div>
        <h2>Question-by-question breakdown</h2>
      </div>
      {filteredItems.length > 0 && <button type="button" className="secondary review-expand-all" onClick={toggleAllFiltered}>
        {allFilteredExpanded ? 'Collapse all' : 'Expand all'}
      </button>}
    </div>

    <div className="review-filters" role="tablist" aria-label="Filter answer review">
      {filters.map(tab => <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={filter === tab.id}
        aria-controls="answer-review-list"
        className={`review-filter-btn${filter === tab.id ? ' active' : ''} filter-${tab.id}`}
        onClick={() => setFilter(tab.id)}
      >
        <span>{tab.label}</span>
        <span className="review-filter-count">{tab.count}</span>
      </button>)}
    </div>

    {filteredItems.length === 0 ? <div className="empty review-empty">{emptyFilterMessages[filter] || 'No questions match this filter.'}</div> : (
      <div id="answer-review-list" className="review-list">
        {filteredItems.map(item => {
          const isExpanded = expandedKeys.has(item.key);
          const statusIcon = item.status === 'correct' ? '✓' : item.status === 'incorrect' ? '✕' : '–';
          const bookmarked = isBookmarked(item.questionId);
          return <article className={`answer-review-item review-status-${item.status}`} key={item.key}>
            <div className="review-item-header-bar">
              <button
                type="button"
                className="review-item-toggle"
                aria-expanded={isExpanded}
                aria-label={`Question ${item.questionNumber}: ${item.statusLabel}, ${item.marksAwarded} of ${item.maxMarks} marks`}
                onClick={() => toggleQuestion(item.key)}
              >
                <div className="review-item-summary">
                  <div className="review-item-top-row">
                    <span className="review-q-number">Question {item.questionNumber}</span>
                    <span className={`review-status-pill is-${item.status}`}>
                      <span aria-hidden="true">{statusIcon}</span> {item.statusLabel}
                    </span>
                    <span className="review-marks-pill">
                      Marks Awarded: <strong>{item.marksAwarded} / {item.maxMarks}</strong>
                    </span>
                  </div>
                  <h3>{item.question}</h3>
                </div>
                <span className={`review-chevron${isExpanded ? ' is-open' : ''}`} aria-hidden="true" />
              </button>
              {onToggleBookmark && <button
                type="button"
                className={`bookmark-toggle-btn${bookmarked ? ' is-bookmarked' : ''}`}
                onClick={() => onToggleBookmark(item)}
                aria-pressed={bookmarked}
                title={bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
              >
                <span aria-hidden="true">{bookmarked ? '★' : '☆'}</span>
                <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>}
            </div>

            {isExpanded && <div className="review-item-body">
              {item.options && <div className="review-options-block">
                <div className="review-sublabel">All Options</div>
                <div className="review-options-grid">
                  {LETTERS.map(letter => {
                    const isSelectedOpt = item.selectedOption === letter;
                    const isCorrectOpt = item.correctOption === letter;
                    const optClass = isCorrectOpt
                      ? 'is-correct-opt'
                      : isSelectedOpt
                        ? 'is-wrong-opt'
                        : '';
                    return <div key={letter} className={`review-option-row ${optClass}`}>
                      <span className="review-option-letter">{letter}</span>
                      <span className="review-option-text">{item.options[letter]}</span>
                      <span className="review-option-tags">
                        {isSelectedOpt && <span className={`review-opt-tag ${isCorrectOpt ? 'is-correct' : 'is-wrong'}`}>Your Answer</span>}
                        {isCorrectOpt && <span className="review-opt-tag is-correct">Correct Answer</span>}
                      </span>
                    </div>;
                  })}
                </div>
              </div>}

              <div className="review-answers-meta">
                <div className={`review-answer-box is-${item.status}`}>
                  <span>Student&apos;s Selected Answer</span>
                  <strong>{item.yourAnswer}</strong>
                </div>
                <div className="review-answer-box is-correct-ref">
                  <span>Correct Answer</span>
                  <strong>{item.correctAnswer}</strong>
                </div>
                <div className="review-answer-box">
                  <span>Marks Awarded</span>
                  <strong>{item.marksAwarded} / {item.maxMarks}</strong>
                </div>
              </div>

              <div className="review-explanation">
                <span>Explanation</span>
                <p>{item.explanation}</p>
              </div>
            </div>}
          </article>;
        })}
      </div>
    )}
  </section>;
}

function ExamTimerBadge({ minutes, seconds, urgent = false }) {
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return (
    <div
      className={`timer ${urgent ? 'urgent' : ''}`}
      role="timer"
      aria-live="polite"
      aria-label={`Time left ${mm} minutes ${ss} seconds`}
    >
      <span className="timer-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 1.5" />
          <path d="M9.5 2h5" />
        </svg>
      </span>
      <span className="timer-body">
        <span className="timer-label">Time Left</span>
        <strong className="timer-clock">{mm}:{ss}</strong>
      </span>
    </div>
  );
}

function ReviewPracticeActions({
  incorrectCount,
  bookmarkCount,
  downloadingPdf,
  loadingPractice,
  canIncludePhoto = false,
  includePhotoInPdf = false,
  onToggleIncludePhoto,
  onDownloadPdf,
  onRetake,
  onReviewAll,
  onPracticeIncorrect,
  onOpenBookmarks,
  onBackToDashboard,
  backLabel = 'Back to Practice',
  notice,
  actionError
}) {
  return <section className="review-practice-panel" aria-label="Review and Practice Actions">
    <div className="review-practice-head">
      <div>
        <div className="eyebrow">REVIEW AND PRACTICE</div>
        <h3>Choose your next step</h3>
      </div>
      {canIncludePhoto && (
        <label className={`pdf-photo-optin${includePhotoInPdf ? ' is-checked' : ''}`}>
          <input
            type="checkbox"
            checked={includePhotoInPdf}
            onChange={e => onToggleIncludePhoto?.(e.target.checked)}
          />
          <span>Include my photo in Result PDF</span>
        </label>
      )}
    </div>
    <div className="review-practice-primary-row">
      <button type="button" className="primary retake-btn" onClick={onRetake}>↻ Retake Test</button>
      <button type="button" className="action-outline-accent pdf-cta-btn" disabled={downloadingPdf} onClick={onDownloadPdf}>
        {downloadingPdf ? 'Preparing PDF…' : '⤓ Download Result PDF'}
      </button>
      <button type="button" className="action-outline-accent practice-cta-btn" disabled={loadingPractice} onClick={onPracticeIncorrect}>
        {loadingPractice
          ? 'Loading practice…'
          : `Practice Incorrect Questions${incorrectCount > 0 ? ` (${incorrectCount})` : ''}`}
      </button>
    </div>
    <div className="review-practice-secondary-row">
      <button type="button" className="secondary" onClick={onReviewAll}>Review All Answers</button>
      <button type="button" className="secondary bookmark-cta-btn" onClick={onOpenBookmarks}>
        ★ Bookmark Questions{bookmarkCount > 0 ? ` (${bookmarkCount})` : ''}
      </button>
      <button type="button" className="action-ghost" onClick={onBackToDashboard}>← {backLabel}</button>
    </div>
    {notice && <p className="review-practice-notice" role="status" aria-live="polite">{notice}</p>}
    {actionError && <p className="error review-practice-error" role="alert">{actionError}</p>}
  </section>;
}

async function runResultPdfDownload({ result, review, fallback, performanceConfig, studentAvatar = null, setBusy, setNotice, setError }) {
  if (!result) return;
  setBusy(true);
  setNotice('');
  setError?.('');
  try {
    // Allow React to paint the PDF loader overlay smoothly before synchronous canvas/PDF work
    if (typeof window !== 'undefined') {
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 45)));
    }
    const resolvedPerf = resolvePerformance(Number(result?.percentage ?? 0), performanceConfig);
    const outcome = await downloadResultPdf({
      result,
      review,
      fallback: {
        performanceLabel: resolvedPerf.label,
        performanceMessage: resolvedPerf.message,
        ...fallback
      },
      logoUrl: olympIqLogo,
      studentAvatar
    });
    if (outcome.method === 'download') {
      setNotice(`Result PDF downloaded (${outcome.fileName}).`);
    } else if (outcome.method === 'share') {
      setNotice(`Result PDF shared (${outcome.fileName}).`);
    }
  } catch (err) {
    setError?.(err?.message || 'Could not generate the result PDF.');
  } finally {
    setBusy(false);
  }
}

function PracticeSessionView({
  questions,
  title = 'Practice Incorrect Questions',
  subtitle = 'Review and retry questions you missed earlier',
  bookmarkedIds,
  onToggleBookmark,
  onBackToResult,
  onBackToDashboard,
  backLabel = 'Back to Practice',
  footerNode = null
}) {
  const [index, setIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState({});
  const [checkedMap, setCheckedMap] = useState({});
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    setIndex(0);
    setSelectedMap({});
    setCheckedMap({});
    setCompleted(false);
  }, [questions]);

  if (!questions?.length) {
    return <section className="content narrow">
      <div className="eyebrow">PRACTICE SESSION</div>
      <h1>{title}</h1>
      <div className="empty">No questions are available in this practice set yet.</div>
      <div className="result-actions">
        {onBackToResult && <button type="button" className="secondary" onClick={onBackToResult}>Back to Result</button>}
        <button type="button" className="primary" onClick={onBackToDashboard}>{backLabel}</button>
      </div>
      {footerNode}
    </section>;
  }

  const current = questions[index];
  const selected = selectedMap[index] || '';
  const isChecked = Boolean(checkedMap[index]);
  const isCorrect = isChecked && selected === current.correctOption;
  const bookmarked = Boolean(bookmarkedIds && bookmarkedIds.has(String(current.questionId)));

  const checkedCount = Object.keys(checkedMap).length;
  const correctCount = questions.filter((q, idx) => checkedMap[idx] && selectedMap[idx] === q.correctOption).length;

  function resetPractice() {
    setIndex(0);
    setSelectedMap({});
    setCheckedMap({});
    setCompleted(false);
  }

  if (completed) {
    const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
    return <section className="content narrow result-content">
      {pct >= 80 && <ConfettiCelebration />}
      <div className="result-icon">✓</div>
      <div className="eyebrow">PRACTICE COMPLETE</div>
      <h1>{pct >= 75 ? 'Great progress!' : 'Nice practice session!'}</h1>
      <div className="result-card result-summary-card">
        <div className="result-hero">
          <div className="grade result-performance-badge tone-very-good">Practice Summary</div>
          <p className="result-performance-message">
            Practice sessions help strengthen your skills and do not change your saved Exam History.
          </p>
          <div className="score">{correctCount}<span> / {questions.length}</span></div>
          <p className="muted result-score-caption">Questions answered correctly in practice ({pct}%)</p>
        </div>
      </div>
      <div className="result-actions">
        <button type="button" className="primary retake-btn" onClick={resetPractice}>↻ Practice Again</button>
        {onBackToResult && <button type="button" className="secondary" onClick={onBackToResult}>Review All Answers</button>}
        <button type="button" className="secondary" onClick={onBackToDashboard}>{backLabel}</button>
      </div>
      {footerNode}
    </section>;
  }

  return <section className="content narrow exam-content">
    <div className="practice-top-bar">
      {onBackToResult
        ? <button type="button" className="back" onClick={onBackToResult}>← Back to Result</button>
        : <button type="button" className="back" onClick={onBackToDashboard}>← {backLabel}</button>}
      <button type="button" className="secondary practice-dashboard-btn" onClick={onBackToDashboard}>{backLabel}</button>
    </div>

    <div className="exam-header">
      <div>
        <div className="eyebrow">PRACTICE SESSION · {subtitle.toUpperCase()}</div>
        <h1>Question {index + 1}<span className="muted"> / {questions.length}</span></h1>
      </div>
      <span className="practice-progress-pill">{checkedCount} of {questions.length} checked</span>
    </div>

    <div className="progress"><span style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>

    <div className="question-card">
      <div className="question-meta">
        <span>{current.subject ? `${current.subject}${current.classNumber ? ` · CLASS ${current.classNumber}` : ''}` : `QUESTION ${index + 1}`}</span>
        <div className="practice-meta-right">
          <span>{current.marks || 1} mark(s)</span>
          {onToggleBookmark && <button
            type="button"
            className={`bookmark-toggle-btn${bookmarked ? ' is-bookmarked' : ''}`}
            onClick={() => onToggleBookmark(current)}
            aria-pressed={bookmarked}
          >
            <span aria-hidden="true">{bookmarked ? '★' : '☆'}</span>
            <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>}
        </div>
      </div>

      <h2>{current.question}</h2>

      <div className="options">
        {LETTERS.map(letter => {
          const isSelectedOpt = selected === letter;
          const isCorrectOpt = current.correctOption === letter;
          let stateClass = '';
          if (isChecked) {
            if (isCorrectOpt) stateClass = 'practice-opt-correct';
            else if (isSelectedOpt) stateClass = 'practice-opt-wrong';
          } else if (isSelectedOpt) {
            stateClass = 'selected';
          }
          return <button
            type="button"
            key={letter}
            disabled={isChecked}
            className={`option ${stateClass}`}
            onClick={() => setSelectedMap(prev => ({ ...prev, [index]: letter }))}
          >
            <span className="letter">{letter}</span>
            <span>{current.options?.[letter]}</span>
            {!isChecked && isSelectedOpt && <b>✓</b>}
            {isChecked && isCorrectOpt && <b>✓ Correct</b>}
            {isChecked && isSelectedOpt && !isCorrectOpt && <b>✕ Your pick</b>}
          </button>;
        })}
      </div>

      {isChecked && <div className={`practice-feedback ${isCorrect ? 'is-correct' : 'is-incorrect'}`}>
        <strong>{isCorrect ? '✓ Correct! Great job.' : `✕ Not quite — Correct Answer: ${current.correctAnswer || `${current.correctOption}. ${current.options?.[current.correctOption]}`}`}</strong>
        <p>{current.explanation}</p>
      </div>}
    </div>

    <div className="exam-controls">
      <button type="button" className="secondary" disabled={index === 0} onClick={() => setIndex(i => i - 1)}>← Previous</button>
      {!isChecked ? (
        <button
          type="button"
          className="primary"
          disabled={!selected}
          onClick={() => setCheckedMap(prev => ({ ...prev, [index]: true }))}
        >
          Check Answer
        </button>
      ) : index < questions.length - 1 ? (
        <button type="button" className="primary" onClick={() => setIndex(i => i + 1)}>Next Question →</button>
      ) : (
        <button type="button" className="primary" onClick={() => setCompleted(true)}>Finish Practice →</button>
      )}
    </div>

    <div className="question-dots">
      {questions.map((q, dotIdx) => {
        const dotChecked = checkedMap[dotIdx];
        const dotCorrect = dotChecked && selectedMap[dotIdx] === q.correctOption;
        return <button
          type="button"
          key={q.questionId || dotIdx}
          className={`${index === dotIdx ? 'active' : ''} ${dotChecked ? (dotCorrect ? 'done' : 'practice-dot-wrong') : selectedMap[dotIdx] ? 'done' : ''}`}
          onClick={() => setIndex(dotIdx)}
        >
          {dotIdx + 1}
        </button>;
      })}
    </div>
    {footerNode}
  </section>;
}

function BookmarkedQuestionsModal({
  open,
  bookmarks,
  incorrectFromCurrent = [],
  onBookmarkAllIncorrect,
  onRemoveBookmark,
  onPracticeBookmarks,
  onClose
}) {
  useModalEscape(open, onClose);
  if (!open) return null;

  const bookmarkedIdSet = new Set((bookmarks || []).map(item => String(item.questionId)));
  const unbookmarkedIncorrect = incorrectFromCurrent.filter(item => !bookmarkedIdSet.has(String(item.questionId)));

  return <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="bookmarks-modal-title" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="admin-modal bookmarks-modal">
      <div className="admin-modal-header">
        <div>
          <div className="eyebrow">SAVED FOR REVIEW</div>
          <h2 id="bookmarks-modal-title">Bookmarked Questions ({bookmarks.length})</h2>
        </div>
        <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Close bookmarks">×</button>
      </div>

      <p className="muted small">Save tricky questions here so you can review explanations and practice them anytime.</p>

      {unbookmarkedIncorrect.length > 0 && onBookmarkAllIncorrect && <div className="bookmarks-quick-bar">
        <span>You have {unbookmarkedIncorrect.length} incorrect {unbookmarkedIncorrect.length === 1 ? 'question' : 'questions'} from this exam not yet bookmarked.</span>
        <button type="button" className="secondary" onClick={onBookmarkAllIncorrect}>
          ★ Bookmark Incorrect ({unbookmarkedIncorrect.length})
        </button>
      </div>}

      {bookmarks.length === 0 ? (
        <div className="empty">No questions bookmarked yet. Use ☆ Bookmark on any question in Answer Review to save it here.</div>
      ) : (
        <div className="bookmarks-list">
          {bookmarks.map((item, idx) => <article className="bookmark-card" key={item.questionId || idx}>
            <div className="bookmark-card-top">
              <span className="bookmark-meta-pill">
                {item.subject || 'Question'}{item.classNumber ? ` · Class ${item.classNumber}` : ''}
              </span>
              <button type="button" className="secondary bookmark-remove-btn" onClick={() => onRemoveBookmark(item)}>
                Remove ★
              </button>
            </div>
            <h3>{item.question}</h3>
            {item.options && <div className="bookmark-options-mini">
              {LETTERS.map(letter => <span key={letter} className={item.correctOption === letter ? 'is-correct' : ''}>
                <strong>{letter}.</strong> {item.options[letter]}
              </span>)}
            </div>}
            <p className="bookmark-answer-line">
              Correct Answer: <strong>{item.correctAnswer || `${item.correctOption}. ${item.options?.[item.correctOption] || ''}`}</strong>
            </p>
            {item.explanation && <p className="bookmark-explanation-line">{item.explanation}</p>}
          </article>)}
        </div>
      )}

      <div className="admin-modal-actions bookmarks-modal-actions">
        <button type="button" className="secondary" onClick={onClose}>Close</button>
        {bookmarks.length > 0 && <button type="button" className="primary" onClick={onPracticeBookmarks}>
          Practice Bookmarked ({bookmarks.length})
        </button>}
      </div>
    </div>
  </div>;
}

function AdminThresholdModal({ open, initialConfig, onClose, onSaved }) {
  const [examNameTemplate, setExamNameTemplate] = useState(DEFAULT_PERFORMANCE_CONFIG.examNameTemplate);
  const [thresholds, setThresholds] = useState(DEFAULT_PERFORMANCE_CONFIG.thresholds);
  const [requiresAdminKey, setRequiresAdminKey] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useModalEscape(open, onClose, saving);

  useEffect(() => {
    if (!open) return;
    setError('');
    setNotice('');
    setLoading(true);
    request('/config/performance')
      .then(data => {
        setExamNameTemplate(data.examNameTemplate || DEFAULT_PERFORMANCE_CONFIG.examNameTemplate);
        setThresholds(Array.isArray(data.thresholds) && data.thresholds.length ? data.thresholds : DEFAULT_PERFORMANCE_CONFIG.thresholds);
        setRequiresAdminKey(Boolean(data.requiresAdminKey));
      })
      .catch(() => {
        setExamNameTemplate(initialConfig?.examNameTemplate || DEFAULT_PERFORMANCE_CONFIG.examNameTemplate);
        setThresholds(initialConfig?.thresholds || DEFAULT_PERFORMANCE_CONFIG.thresholds);
      })
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  function updateRow(rowIndex, field, value) {
    setThresholds(prev => prev.map((row, idx) => idx === rowIndex ? { ...row, [field]: value } : row));
    setNotice('');
  }

  function addRow() {
    setThresholds(prev => [...prev, { minPercentage: 50, label: '', message: '' }]);
    setNotice('');
  }

  function removeRow(rowIndex) {
    if (thresholds.length <= 1) return;
    setThresholds(prev => prev.filter((_, idx) => idx !== rowIndex));
    setNotice('');
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const payload = {
        examNameTemplate: examNameTemplate.trim() || '{subject} Exam',
        thresholds: thresholds.map(row => ({
          minPercentage: Number(row.minPercentage),
          label: String(row.label || '').trim(),
          message: String(row.message || '').trim()
        }))
      };
      const data = await request('/admin/performance-config', {
        method: 'PUT',
        headers: adminKey ? { 'x-admin-key': adminKey } : {},
        body: JSON.stringify(payload)
      });
      setExamNameTemplate(data.examNameTemplate);
      setThresholds(data.thresholds);
      onSaved({ examNameTemplate: data.examNameTemplate, thresholds: data.thresholds });
      setNotice('Performance thresholds saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const data = await request('/admin/performance-config/reset', {
        method: 'POST',
        headers: adminKey ? { 'x-admin-key': adminKey } : {}
      });
      setExamNameTemplate(data.examNameTemplate);
      setThresholds(data.thresholds);
      onSaved({ examNameTemplate: data.examNameTemplate, thresholds: data.thresholds });
      setNotice('Restored default performance thresholds.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="admin-threshold-title" onClick={e => { if (e.target === e.currentTarget && !saving) onClose(); }}>
    <div className="admin-modal">
      <div className="admin-modal-header">
        <div>
          <div className="eyebrow">ADMINISTRATOR SETTINGS</div>
          <h2 id="admin-threshold-title">Performance Label Thresholds</h2>
        </div>
        <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Close settings">×</button>
      </div>
      <p className="muted small">Configure score percentage cutoffs and supportive labels shown on the Result Summary Card. A 0% floor tier is ensured automatically.</p>
      {loading ? <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading settings…</span></div> : <form className="admin-modal-form" onSubmit={handleSave}>
        <label className="admin-field">
          <span>Exam Name Template <small>(supports {'{subject}'} and {'{class}'})</small></span>
          <input type="text" value={examNameTemplate} onChange={e => setExamNameTemplate(e.target.value)} placeholder="{subject} Exam" />
        </label>
        {requiresAdminKey && <label className="admin-field">
          <span>Administrator Passcode</span>
          <input type="password" required value={adminKey} onChange={e => setAdminKey(e.target.value)} placeholder="Enter ADMIN_KEY" />
        </label>}
        <div className="admin-threshold-list">
          {thresholds.map((row, rowIndex) => <div className="admin-threshold-row" key={rowIndex}>
            <label>
              <span>Min %</span>
              <input type="number" min="0" max="100" step="1" required value={row.minPercentage} onChange={e => updateRow(rowIndex, 'minPercentage', e.target.value)} />
            </label>
            <label>
              <span>Label</span>
              <input type="text" required value={row.label} onChange={e => updateRow(rowIndex, 'label', e.target.value)} placeholder="e.g. Excellent" />
            </label>
            <label className="admin-threshold-message">
              <span>Encouraging Message</span>
              <input type="text" value={row.message || ''} onChange={e => updateRow(rowIndex, 'message', e.target.value)} placeholder="Warm message for students" />
            </label>
            <button type="button" className="secondary admin-remove-btn" disabled={thresholds.length <= 1} onClick={() => removeRow(rowIndex)} title="Remove tier">Remove</button>
          </div>)}
        </div>
        <div className="admin-modal-toolbar">
          <button type="button" className="secondary" onClick={addRow}>+ Add tier</button>
          <button type="button" className="secondary" disabled={saving} onClick={handleReset}>Reset defaults</button>
        </div>
        {error && <div className="error">{error}</div>}
        {notice && <div className="admin-notice">{notice}</div>}
        <div className="admin-modal-actions">
          <button type="button" className="secondary" onClick={onClose}>Close</button>
          <button type="submit" className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Settings'}</button>
        </div>
      </form>}
    </div>
  </div>;
}

function RetakeConfirmModal({ open, examName, subject, classNumber, busy, error, onCancel, onConfirm }) {
  useModalEscape(open, onCancel, busy);
  if (!open) return null;
  return <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="retake-confirm-title" onClick={e => { if (e.target === e.currentTarget && !busy) onCancel(); }}>
    <div className="admin-modal retake-modal">
      <div className="admin-modal-header">
        <div>
          <div className="eyebrow">NEW EXAM ATTEMPT</div>
          <h2 id="retake-confirm-title">Retake this test?</h2>
        </div>
        <button type="button" className="admin-modal-close" disabled={busy} onClick={onCancel} aria-label="Cancel retake">×</button>
      </div>
      <p className="retake-modal-lead">
        You are about to start a fresh attempt for <strong>{examName || `${subject} Exam`}</strong>
        {classNumber ? ` (Class ${classNumber})` : ''}.
      </p>
      <div className="retake-modal-note">
        <ul>
          <li>A brand-new exam attempt will be created with freshly reset answer selections.</li>
          <li>The exam timer will reset to the full duration.</li>
          <li>Your previous result will stay saved in Exam History and will not be overwritten.</li>
        </ul>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="admin-modal-actions">
        <button type="button" className="secondary" disabled={busy} onClick={onCancel}>Cancel</button>
        <button type="button" className="primary" disabled={busy} onClick={onConfirm}>
          {busy ? 'Starting new attempt…' : 'Confirm & Retake Test'}
        </button>
      </div>
    </div>
  </div>;
}

function toLocalDateKey(value) {
  if (!value) return '';
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  const dmy = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return '';
}

function ExamHistorySection({
  history,
  currentAttemptId,
  subtitle = 'Saved exam attempts',
  onReviewAttempt,
  onRetakeAttempt,
  reviewingAttemptId
}) {
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [sectionOpen, setSectionOpen] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());

  if (!Array.isArray(history) || !history.length) return null;

  const availableClasses = [...new Set(
    history.map(item => item.classNumber).filter(value => value !== null && value !== undefined && value !== '')
  )].sort((a, b) => Number(a) - Number(b));

  const classScopedItems = classFilter === 'all'
    ? history
    : history.filter(item => String(item.classNumber) === String(classFilter));

  const availableSubjects = [...new Set(
    classScopedItems.map(item => String(item.subject || '').trim()).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));

  const activeSubjectFilter = subjectFilter === 'all' || availableSubjects.includes(subjectFilter)
    ? subjectFilter
    : 'all';

  const filteredItems = history
    .map((item, idx) => ({ item, attemptNumber: history.length - idx, rowKey: String(item.attemptId || `${item.submittedAt || 'attempt'}-${idx}`) }))
    .filter(({ item }) => classFilter === 'all' || String(item.classNumber) === String(classFilter))
    .filter(({ item }) => activeSubjectFilter === 'all' || String(item.subject || '').trim() === activeSubjectFilter)
    .filter(({ item }) => !dateFilter || toLocalDateKey(item.submittedAt || item.testDate) === dateFilter);

  const hasActiveFilters = classFilter !== 'all' || activeSubjectFilter !== 'all' || Boolean(dateFilter);
  const expandedCount = filteredItems.filter(({ rowKey }) => expandedKeys.has(rowKey)).length;
  const allExpanded = filteredItems.length > 0 && expandedCount === filteredItems.length;

  function clearFilters() {
    setClassFilter('all');
    setSubjectFilter('all');
    setDateFilter('');
  }

  function toggleRow(rowKey) {
    setExpandedKeys(prev => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  }

  function toggleExpandAll() {
    if (allExpanded) {
      setExpandedKeys(new Set());
    } else {
      setExpandedKeys(new Set(filteredItems.map(entry => entry.rowKey)));
    }
  }

  const latestEntry = history[0];

  return <section className={`exam-history exam-history-box${sectionOpen ? ' is-open' : ' is-collapsed'}`} aria-label="Exam History">
    <button
      type="button"
      className="history-section-toggle"
      aria-expanded={sectionOpen}
      onClick={() => setSectionOpen(open => !open)}
    >
      <div className="history-section-title">
        <div className="history-title-lead">
          <span className="perf-head-icon tone-purple"><NavIcon name="calendar" size={17} /></span>
          <div>
            <div className="eyebrow">EXAM HISTORY</div>
            <h2>Previous attempts</h2>
          </div>
        </div>
      </div>
      <div className="history-header-controls">
        {latestEntry && (
          <span className="history-attempt-badge">
            Latest: {latestEntry.marksObtained}/{latestEntry.totalMarks} ({Number(latestEntry.percentage ?? 0)}%)
          </span>
        )}
        <span className="history-count">
          {filteredItems.length}{hasActiveFilters ? ` of ${history.length}` : ''} {history.length === 1 ? 'attempt' : 'attempts'}
        </span>
        <span className="history-box-pill">
          {sectionOpen ? '▾ Collapse' : '▸ Expand'}
        </span>
      </div>
    </button>

    {sectionOpen && <div className="history-section-body">
      <div className="history-body-toolbar">
        <span className="history-count">{subtitle}</span>
        {filteredItems.length > 0 && (
          <button type="button" className="secondary history-toggle-btn" onClick={toggleExpandAll}>
            {allExpanded ? 'Collapse All Rows' : 'Expand All Rows'}
          </button>
        )}
      </div>
      <div className="history-filters" aria-label="Filter exam history">
        <label className="history-filter-field">
          <span className="prep-field-label"><NavIcon name="layers" size={12} /> Class</span>
          <span className="select-control">
            <select value={classFilter} onChange={e => { setClassFilter(e.target.value); setSubjectFilter('all'); }}>
              <option value="all">All Classes</option>
              {availableClasses.map(cls => <option key={cls} value={String(cls)}>Class {cls}</option>)}
            </select>
            <span className="select-control-arrow" aria-hidden="true" />
          </span>
        </label>

        <label className="history-filter-field">
          <span className="prep-field-label"><NavIcon name="topic" size={12} /> Subject</span>
          <span className="select-control">
            <select value={activeSubjectFilter} onChange={e => setSubjectFilter(e.target.value)}>
              <option value="all">All Subjects</option>
              {availableSubjects.map(subj => <option key={subj} value={subj}>{subj}</option>)}
            </select>
            <span className="select-control-arrow" aria-hidden="true" />
          </span>
        </label>

        <label className="history-filter-field">
          <span className="prep-field-label"><NavIcon name="calendar" size={12} /> Date</span>
          <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
        </label>

        {hasActiveFilters && <button type="button" className="secondary history-clear-btn" onClick={clearFilters}>
          Clear filters
        </button>}
      </div>

      {filteredItems.length === 0 ? (
        <div className="empty history-empty">
          <p>No exam attempts match the selected filters.</p>
          <button type="button" className="secondary" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <div className="history-list">
          {filteredItems.map(({ item, attemptNumber, rowKey }) => {
            const isCurrent = Boolean(currentAttemptId && item.attemptId === currentAttemptId);
            const isLatestAttempt = Boolean(
              latestEntry && (
                (item.attemptId && latestEntry.attemptId && item.attemptId === latestEntry.attemptId) ||
                attemptNumber === history.length
              )
            );
            const isExpanded = expandedKeys.has(rowKey);
            const pct = Number(item.percentage ?? 0);
            const tone = performanceTone(pct);
            const isReviewing = Boolean(reviewingAttemptId && reviewingAttemptId === item.attemptId);
            const fullExamTitle = item.examName || `${item.subject} Exam`;
            return <article className={`history-item${isCurrent ? ' is-current' : ''}${isLatestAttempt ? ' is-latest' : ''}${isExpanded ? ' is-expanded' : ' is-collapsed'}`} key={rowKey}>
              <button
                type="button"
                className="history-item-toggle"
                aria-expanded={isExpanded}
                title={fullExamTitle}
                onClick={() => toggleRow(rowKey)}
              >
                <div className="history-item-main">
                  <div className="history-item-badges">
                    <span className="history-attempt-badge">Attempt #{attemptNumber}</span>
                    {isLatestAttempt && <span className="history-latest-badge">★ Latest Exam</span>}
                    {isCurrent && !isLatestAttempt && <span className="history-current-badge">Current</span>}
                    {item.performanceLabel && <span className={`history-perf-pill tone-${tone}`}>{item.performanceLabel}</span>}
                  </div>
                  <h3 title={fullExamTitle}>{fullExamTitle}</h3>
                </div>
                <div className="history-item-summary-right">
                  <div className="history-item-score">
                    <strong>{item.marksObtained}<span> / {item.totalMarks}</span></strong>
                    <small>{pct}%</small>
                  </div>
                  <span className="history-chevron" aria-hidden="true">{isExpanded ? '▾' : '▸'}</span>
                </div>
              </button>

              {isExpanded && (
                <div className="history-item-body">
                  <div className="history-item-details">
                    <span><strong>Test Name:</strong> {item.examName || `${item.subject} Exam`}</span>
                    {item.classNumber ? <span><strong>Class:</strong> Class {item.classNumber}</span> : null}
                    {item.subject ? <span><strong>Subject:</strong> {item.subject}</span> : null}
                    <span><strong>Attempt Date:</strong> {item.testDate || 'Recorded attempt'}</span>
                    <span><strong>Time Taken:</strong> {item.timeTaken || 'Not recorded'}</span>
                  </div>
                  <div className="history-item-actions">
                    {onReviewAttempt && <button
                      type="button"
                      className="secondary history-action-btn"
                      disabled={isReviewing}
                      onClick={() => onReviewAttempt(item)}
                    >
                      {isReviewing ? 'Loading…' : 'Review Result'}
                    </button>}
                    {onRetakeAttempt && <button
                      type="button"
                      className="primary history-action-btn"
                      onClick={() => onRetakeAttempt(item)}
                    >
                      ↻ Retake
                    </button>}
                  </div>
                </div>
              )}
            </article>;
          })}
        </div>
      )}
    </div>}
  </section>;
}

function ConfettiCelebration() {
  return <div className="confetti-celebration" aria-hidden="true">
    {Array.from({ length: 64 }, (_, index) => <span key={index} className="confetti-piece" style={{
      left: `${(index * 37 + 7) % 100}%`,
      width: `${5 + (index * 3) % 6}px`,
      height: `${8 + (index * 7) % 7}px`,
      backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      borderRadius: index % 4 === 0 ? '50%' : '2px',
      animationDelay: `${(index % 8) * 0.07}s`,
      animationDuration: `${3.2 + (index % 6) * 0.2}s`,
      '--confetti-drift': `${(index * 31) % 161 - 80}px`,
      '--confetti-spin': `${360 + (index * 71) % 720}deg`
    }} />)}
  </div>;
}

async function request(path, options = {}) {
  const { timeoutMs = 25000, signal: externalSignal, headers: customHeaders, ...fetchOptions } = options;
  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort(externalSignal.reason);
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timerId = timeoutMs > 0 ? setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs) : null;
  const token = localStorage.getItem('examly_token');
  try {
    const response = await fetch(`${API}${path}`, {
      ...fetchOptions,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(customHeaders || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status})`);
      error.status = response.status;
      error.code = data.code;
      error.data = data;
      throw error;
    }
    return data;
  } catch (err) {
    if (timedOut) {
      const timeoutErr = new Error('Server took too long to respond. Please try again.');
      timeoutErr.code = 'REQUEST_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    if (timerId) clearTimeout(timerId);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  }
}

function ThemeToggle({ theme, onToggle }) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  return <button className="theme-toggle" type="button" onClick={onToggle} aria-label={`Switch to ${nextTheme} theme`} title={`Switch to ${nextTheme} theme`}>
    <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
    <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
  </button>;
}

function BrandLogo({ onClick, label = 'Go to dashboard' }) {
  if (onClick) {
    return (
      <button type="button" className="logo brand-logo brand-logo-btn" onClick={onClick} aria-label={label} title={label}>
        <img src={olympIqLogo} alt="OlympIQ" />
        <span>OlympIQ</span>
      </button>
    );
  }
  return <div className="logo brand-logo"><img src={olympIqLogo} alt="OlympIQ" /><span>OlympIQ</span></div>;
}

function useHeaderScrolled() {
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const previousScrollY = useRef(0);

  useEffect(() => {
    let idleTimer;
    const revealWhenIdle = () => {
      clearTimeout(idleTimer);
      if (window.scrollY > 16) {
        idleTimer = setTimeout(() => setHeaderHidden(false), HEADER_IDLE_REVEAL_MS);
      }
    };
    const updateHeader = () => {
      const currentScrollY = Math.max(0, window.scrollY);
      const scrollDelta = currentScrollY - previousScrollY.current;
      setHeaderScrolled(current => currentScrollY > (current ? 4 : 16));
      if (currentScrollY <= 16) setHeaderHidden(false);
      else if (scrollDelta > 6) setHeaderHidden(true);
      else if (scrollDelta < -6) setHeaderHidden(false);
      revealWhenIdle();
      previousScrollY.current = currentScrollY;
    };
    previousScrollY.current = window.scrollY;
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    window.addEventListener('pointermove', revealWhenIdle, { passive: true });
    window.addEventListener('pointerdown', revealWhenIdle, { passive: true });
    window.addEventListener('touchstart', revealWhenIdle, { passive: true });
    window.addEventListener('keydown', revealWhenIdle);
    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener('scroll', updateHeader);
      window.removeEventListener('pointermove', revealWhenIdle);
      window.removeEventListener('pointerdown', revealWhenIdle);
      window.removeEventListener('touchstart', revealWhenIdle);
      window.removeEventListener('keydown', revealWhenIdle);
    };
  }, []);

  return { headerScrolled, headerHidden };
}

let googleScriptPromise = null;
function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser required for Google Sign-In.'));
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
  if (googleScriptPromise) return googleScriptPromise;
  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.oauth2) resolve(window.google);
      else reject(new Error('Google Identity script loaded without OAuth support.'));
    };
    script.onerror = () => {
      googleScriptPromise = null;
      reject(new Error('Could not load Google Sign-In script. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });
  return googleScriptPromise;
}

function Auth({ onLogin, onBack, onNavigate, theme, onToggleTheme, onOpenAdmin }) {
  const [mode, setMode] = useState('register');
  const [loginMethod, setLoginMethod] = useState('password');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(() => String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim());

  useEffect(() => {
    let active = true;
    request('/auth/config')
      .then(cfg => {
        const cid = String(cfg?.googleClientId || cfg?.clientId || '').trim();
        if (active && cid) setGoogleClientId(cid);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('auth-screen');
    return () => root.classList.remove('auth-screen');
  }, []);

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      let data;
      if (mode === 'login' && loginMethod === 'otp') {
        data = await request('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ mobile, otp }) });
      } else {
        data = await request(`/auth/${mode}`, { method: 'POST', body: JSON.stringify({ name, email, mobile, password }) });
      }
      localStorage.setItem('examly_token', data.token);
      onLogin(data.student);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function sendOtp() {
    setError(''); setBusy(true);
    try {
      const data = await request('/auth/otp/send', { method: 'POST', body: JSON.stringify({ mobile }) });
      setOtpSent(true);
      setDemoOtp(data.demoOtp || '');
      setError('');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function startGoogleAuth() {
    setError('');
    setGoogleBusy(true);
    try {
      let resolvedClientId = googleClientId;
      if (!resolvedClientId) {
        try {
          const cfg = await request('/auth/config');
          resolvedClientId = String(cfg?.googleClientId || cfg?.clientId || '').trim();
          if (resolvedClientId) setGoogleClientId(resolvedClientId);
        } catch (cfgErr) {
          setGoogleBusy(false);
          setError(`Backend /api/auth/config unavailable (${cfgErr.message || '404'}). Deploy the latest server code to Render or run the local server.`);
          return;
        }
      }
      if (!resolvedClientId) {
        setGoogleBusy(false);
        setError('Google Sign-In requires GOOGLE_CLIENT_ID to be configured on the server.');
        return;
      }
      const google = await loadGoogleIdentityScript();
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: resolvedClientId,
        scope: 'openid email profile',
        callback: async tokenResponse => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            setGoogleBusy(false);
            if (tokenResponse?.error && tokenResponse.error !== 'popup_closed_by_user') {
              setError(tokenResponse.error_description || 'Google authentication was cancelled.');
            }
            return;
          }
          try {
            const data = await request('/auth/google', {
              method: 'POST',
              body: JSON.stringify({ accessToken: tokenResponse.access_token })
            });
            localStorage.setItem('examly_token', data.token);
            onLogin(data.student);
          } catch (err) {
            setError(err.message || 'Could not complete Google Sign-In.');
          } finally {
            setGoogleBusy(false);
          }
        },
        error_callback: err => {
          setGoogleBusy(false);
          if (err?.type && err.type !== 'popup_closed') {
            setError('Could not open Google Sign-In popup. Please allow popups and try again.');
          }
        }
      });
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      setGoogleBusy(false);
      setError(err.message || 'Could not start Google Sign-In.');
    }
  }

  return <div className="auth-page">
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-actions">
          <button className="back" onClick={onBack}>← Back to exam selection</button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
        <BrandLogo />
        <div className="eyebrow">STUDENT PORTAL</div>
        <h1>{mode === 'register' ? 'Create your account.' : 'Welcome back.'}</h1>
        <p className="muted">Sign in to access your examinations and results.</p>
        <button
          type="button"
          className="google-auth-btn"
          disabled={busy || googleBusy}
          onClick={startGoogleAuth}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.52 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3.01h3.86c2.26-2.09 3.59-5.17 3.59-8.83z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3.01c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.63H1.29C.47 8.26 0 10.08 0 12s.47 3.74 1.29 5.37l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.63l3.98 3.09c.95-2.85 3.6-4.97 6.73-4.97z" />
          </svg>
          <span>{googleBusy ? 'Connecting to Google…' : 'Continue with Google'}</span>
        </button>
        <div className="auth-divider"><span>or continue with email / mobile</span></div>
        {mode === 'login' && <div className="auth-tabs">
          <button type="button" className={loginMethod === 'password' ? 'active' : ''} onClick={() => { setLoginMethod('password'); setError(''); }}>Password</button>
          <button type="button" className={loginMethod === 'otp' ? 'active' : ''} onClick={() => { setLoginMethod('otp'); setError(''); }}>Mobile OTP</button>
        </div>}
        <form onSubmit={submit}>
          {mode === 'register' && <label>Full name<input required value={name} onChange={e => setName(e.target.value)} placeholder="Your name" /></label>}
          {(mode === 'register' || loginMethod === 'password') && <label>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>}
          {(mode === 'register' || loginMethod === 'otp') && <label>Mobile number<input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength="10" value={mobile} onChange={e => { setMobile(e.target.value.replace(/\D/g, '')); setOtpSent(false); setDemoOtp(''); }} placeholder="10-digit mobile number" /></label>}
          {mode === 'register' && <label>Password<input required minLength="6" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" /></label>}
          {mode === 'login' && loginMethod === 'password' && <label>Password<input required type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" /></label>}
          {mode === 'login' && loginMethod === 'otp' && <>
            <button type="button" className="secondary full" disabled={busy || mobile.length !== 10} onClick={sendOtp}>{otpSent ? 'Resend OTP' : 'Send OTP'}</button>
            {demoOtp && <div className="otp-demo">Development OTP: <strong>{demoOtp}</strong></div>}
            {otpSent && <label>Enter OTP<input required type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="6-digit OTP" /></label>}
          </>}
          {error && <div className="error">{error}</div>}
          {!(mode === 'login' && loginMethod === 'otp') && <button className="primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Login'}</button>}
          {mode === 'login' && loginMethod === 'otp' && <button className="primary full" disabled={busy || !otpSent} onClick={submit}>{busy ? 'Please wait…' : 'Verify & Login'}</button>}
        </form>
        <p className="switch">{mode === 'register' ? 'Already registered?' : 'New student?'} <button onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); setOtpSent(false); setDemoOtp(''); }}>{mode === 'register' ? 'Login' : 'Register'}</button></p>
      </div>
      <div className="auth-illustration">
        <div className="illustration-frame">
          <img src={theme === 'light' ? pencilFlightLight : pencilFlight} alt="A boy and a girl flying together on a pencil" />
        </div>
      </div>
      <AppFooter onNavigate={onNavigate || (() => onBack?.())} onOpenAdmin={onOpenAdmin} />
    </div>
  </div>;
}

function ClassPillsBar({ items = [], selectedClass, onSelect, classCounts = {}, showEmpty = false }) {
  const list = items.filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="class-pills-bar" role="group" aria-label="Select class">
      {list.map(entry => {
        const cls = typeof entry === 'object' ? entry.classNumber : Number(entry);
        const count = typeof entry === 'object' ? Number(entry.testCount ?? classCounts[cls] ?? 0) : Number(classCounts[cls] ?? 0);
        if (!showEmpty && count === 0 && typeof entry === 'object') return null;
        const active = String(selectedClass) === String(cls);
        return (
          <button
            key={cls}
            type="button"
            className={`class-pill-btn${active ? ' is-active' : ''}${count === 0 ? ' is-empty' : ''}`}
            onClick={() => onSelect(String(cls))}
          >
            <span>Class {cls}</span>
            {count > 0 && <small>{count}</small>}
          </button>
        );
      })}
    </div>
  );
}

function GuestExam({ classes, classCounts = {}, initialClass = '', initialSubject = '', subjects, theme, onToggleTheme, onBack, onNavigate, onRequireAuth, performanceConfig, onOpenAdmin }) {
  const { headerScrolled, headerHidden } = useHeaderScrolled();
  const [selectedClass, setSelectedClass] = useState(String(initialClass || classes[0] || ''));
  const [selectedSubject, setSelectedSubject] = useState(String(initialSubject || ''));
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [attemptId, setAttemptId] = useState('');
  const [exam, setExam] = useState([]);
  const [examName, setExamName] = useState('');
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [index, setIndex] = useState(0);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [view, setView] = useState('selection');
  const [result, setResult] = useState(null);
  const [review, setReview] = useState([]);
  const [guestHistory, setGuestHistory] = useState([]);
  const [guestIncorrectPool, setGuestIncorrectPool] = useState([]);
  const [guestBookmarks, setGuestBookmarks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('examly_guest_bookmarks') || '[]'); }
    catch { return []; }
  });
  const [practiceQuestions, setPracticeQuestions] = useState([]);
  const [practiceMeta, setPracticeMeta] = useState({ title: 'Practice Incorrect Questions', subtitle: 'Incorrect Questions', returnView: 'result' });
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [reviewCommand, setReviewCommand] = useState({ filter: 'all', expandAll: true, seq: 0 });
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [lastTimeTaken, setLastTimeTaken] = useState(null);
  const [retakeTarget, setRetakeTarget] = useState(null);
  const [retaking, setRetaking] = useState(false);
  const [retakeError, setRetakeError] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionLoader, setActionLoader] = useState('');
  const [error, setError] = useState('');
  const [lockedTest, setLockedTest] = useState(null);
  const examStartedAt = useRef(null);
  const deadline = useRef(null);
  const deadlineAlertShown = useRef(false);
  const submissionStarted = useRef(false);
  const remaining = minutes * 60 + seconds;
  const guestBookmarkedIds = new Set(guestBookmarks.map(item => String(item.questionId)));

  useEffect(() => {
    try { localStorage.setItem('examly_guest_bookmarks', JSON.stringify(guestBookmarks)); }
    catch {}
  }, [guestBookmarks]);

  useEffect(() => {
    const active = view === 'exam' || view === 'practice';
    document.documentElement.classList.toggle('exam-focus-active', active);
    return () => document.documentElement.classList.remove('exam-focus-active');
  }, [view]);

  function normalizePracticeQuestion(item, fallbackSubject = selectedSubject, fallbackClass = selectedClass) {
    return {
      questionId: String(item.questionId || item.id),
      classNumber: item.classNumber ?? (fallbackClass ? Number(fallbackClass) : null),
      subject: item.subject || fallbackSubject || '',
      question: item.question,
      options: item.options || null,
      correctOption: item.correctOption || item.answer || '',
      correctAnswer: item.correctAnswer || '',
      explanation: item.explanation || '',
      marks: item.maxMarks || item.marks || 1
    };
  }

  function toggleGuestBookmark(item) {
    const id = String(item.questionId || item.id);
    setGuestBookmarks(prev => {
      if (prev.some(entry => String(entry.questionId) === id)) {
        return prev.filter(entry => String(entry.questionId) !== id);
      }
      return [normalizePracticeQuestion(item), ...prev];
    });
  }

  function bookmarkAllGuestIncorrect() {
    const incorrectItems = (review || []).filter(item => item.status === 'incorrect');
    if (!incorrectItems.length) return;
    setGuestBookmarks(prev => {
      const existing = new Set(prev.map(entry => String(entry.questionId)));
      const additions = incorrectItems
        .filter(item => !existing.has(String(item.questionId)))
        .map(item => normalizePracticeQuestion(item));
      return [...additions, ...prev];
    });
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view]);

  useEffect(() => {
    if (!selectedClass && classes.length) setSelectedClass(String(classes[0]));
  }, [classes, selectedClass]);

  useEffect(() => {
    if (!selectedClass) {
      setAvailableSubjects([]);
      setSelectedSubject('');
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timerId = setTimeout(() => { timedOut = true; controller.abort(); }, 20000);
    setLoading(true);
    setError('');
    fetch(`${API}/subjects?class=${encodeURIComponent(selectedClass)}`, { signal: controller.signal })
      .then(response => response.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setAvailableSubjects(data.subjects || []);
        setSelectedSubject(current => data.subjects?.some(item => (item.testId || item.subject) === current || item.subject === current) ? current : '');
      })
      .catch(err => {
        if (err?.name === 'AbortError' && !timedOut) return;
        setError(timedOut ? 'Server took too long to respond. Please select the class again.' : err.message);
      })
      .finally(() => {
        clearTimeout(timerId);
        if (!controller.signal.aborted || timedOut) setLoading(false);
      });
    return () => {
      clearTimeout(timerId);
      controller.abort();
    };
  }, [selectedClass]);

  function handleGuestClassSelect(val) {
    const next = String(val || '');
    if (next === selectedClass) return;
    setSelectedClass(next);
    setSelectedSubject('');
    setAvailableSubjects([]);
  }

  async function startExam(targetSelection = selectedSubject, targetClass = selectedClass) {
    if (!targetClass || !targetSelection) return;
    setLoading(true); setActionLoader('starting'); setError('');
    const subjectInfo = availableSubjects.find(item => (item.testId || item.subject) === targetSelection || item.subject === targetSelection);
    const resolvedSubject = subjectInfo?.subject || targetSelection;
    try {
      const testQuery = subjectInfo?.testId ? `&testId=${encodeURIComponent(subjectInfo.testId)}` : '';
      const data = await request(`/public/exam/${encodeURIComponent(resolvedSubject)}?class=${targetClass}${testQuery}`);
      if (!data.questions.length) throw new Error('No questions are available.');
      submissionStarted.current = false;
      deadline.current = null;
      deadlineAlertShown.current = false;
      examStartedAt.current = Date.now();
      setSelectedClass(String(targetClass));
      setSelectedSubject(resolvedSubject);
      setAttemptId(data.attemptId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      setExamName(data.examName || `${targetSubject} Exam`);
      setLastTimeTaken(null);
      setActionNotice('');
      setActionError('');
      setMinutes(data.durationMinutes || 5);
      setSeconds(0);
      setExam(data.questions); setAnswers({}); setFlagged({}); setShowSubmitConfirm(false); setIndex(0); setResult(null); setReview([]); setView('exam');
      return true;
    } catch (err) {
      if (err.code === 'PREMIUM_REQUIRED') {
        const meta = availableSubjects.find(item => item.subject === targetSubject) || err.data?.test || {
          subject: targetSubject,
          classNumber: Number(targetClass)
        };
        setLockedTest(meta);
        setView('premium-gate');
        setError('');
        return false;
      }
      setError(err.message);
      setRetakeError(err.message);
      return false;
    } finally {
      setLoading(false);
      setActionLoader('');
    }
  }

  async function confirmRetake() {
    if (!retakeTarget) return;
    setRetaking(true);
    setRetakeError('');
    try {
      const started = await startExam(retakeTarget.subject, retakeTarget.classNumber);
      if (started) setRetakeTarget(null);
    } finally {
      setRetaking(false);
    }
  }

  function reviewGuestAttempt(item) {
    if (!item) return;
    if (item.classNumber) setSelectedClass(String(item.classNumber));
    if (item.subject) setSelectedSubject(item.subject);
    setAttemptId(item.attemptId || '');
    setExamName(item.examName || `${item.subject} Exam`);
    setResult(item);
    setReview(item.review || []);
    setLastTimeTaken(item.timeTakenSeconds ?? null);
    setActionNotice('');
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitExam({ autoSubmitted = false } = {}) {
    if (submissionStarted.current || loading || !exam.length) return;
    submissionStarted.current = true;
    setLoading(true); setActionLoader('submitting'); setError('');
    const elapsedSeconds = examStartedAt.current ? Math.max(0, Math.round((Date.now() - examStartedAt.current) / 1000)) : null;
    setLastTimeTaken(elapsedSeconds);
    try {
      const data = await request('/public/exam/submit', {
        method: 'POST',
        body: JSON.stringify({
          attemptId,
          subject: selectedSubject,
          class: Number(selectedClass),
          timeTakenSeconds: elapsedSeconds,
          answers: exam.map((question, questionIndex) => ({ questionId: question.id, selected: answers[questionIndex] || '' }))
        })
      });
      setResult(data.result);
      const nextReview = data.review || [];
      setReview(nextReview);
      setActionNotice(autoSubmitted ? 'Time ended — your exam was submitted automatically.' : '');
      const wrongItems = nextReview
        .filter(item => item.status === 'incorrect')
        .map(item => normalizePracticeQuestion(item));
      if (wrongItems.length) {
        setGuestIncorrectPool(prev => {
          const map = new Map(prev.map(item => [String(item.questionId), item]));
          wrongItems.forEach(item => map.set(String(item.questionId), item));
          return Array.from(map.values());
        });
      }
      setGuestHistory(prev => {
        const nextId = data.result?.attemptId || attemptId;
        if (nextId && prev.some(entry => entry.attemptId === nextId)) return prev;
        return [{ ...data.result, review: nextReview }, ...prev];
      });
      setView('result');
    } catch (err) {
      submissionStarted.current = false;
      setError(err.message);
    } finally {
      setLoading(false);
      setActionLoader('');
    }
  }

  function handleGuestReviewAll() {
    setActionNotice('');
    setReviewCommand(prev => ({ filter: 'all', expandAll: true, seq: prev.seq + 1 }));
    setTimeout(() => {
      document.getElementById('answer-review-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  }

  function handleGuestPracticeIncorrect() {
    const currentWrong = (review || [])
      .filter(item => item.status === 'incorrect')
      .map(item => normalizePracticeQuestion(item));
    const pool = currentWrong.length ? currentWrong : guestIncorrectPool;
    if (!pool.length) {
      setActionNotice('Great job! You have no incorrect questions to practice right now.');
      return;
    }
    setActionNotice('');
    setPracticeQuestions(pool);
    setPracticeMeta({
      title: 'Practice Incorrect Questions',
      subtitle: currentWrong.length ? `${selectedSubject} · Missed Questions` : 'Previous Incorrect Questions',
      returnView: result ? 'result' : 'selection'
    });
    setView('practice');
  }

  function triggerGuestPdf() {
    runResultPdfDownload({
      result,
      review,
      performanceConfig,
      fallback: {
        studentName: 'Guest Student',
        examName,
        classNumber: selectedClass,
        subject: selectedSubject,
        totalQuestions: exam.length,
        timeTaken: formatDuration(lastTimeTaken)
      },
      setBusy: setDownloadingPdf,
      setNotice: setActionNotice,
      setError: setActionError
    });
  }

  async function downloadHistoryAttemptPdf(item) {
    if (!item?.attemptId || downloadingPdf) return;
    setDownloadingPdf(true);
    setActionNotice('');
    setActionError('');
    try {
      const data = await request(`/attempts/${encodeURIComponent(item.attemptId)}`);
      const attemptResult = data.result || item;
      const attemptReview = data.review || [];
      const authToken = localStorage.getItem('examly_token') || '';
      await runResultPdfDownload({
        result: attemptResult,
        review: attemptReview,
        performanceConfig,
        studentAvatar: includePhotoInPdf && student?.avatarUrl
          ? {
              enabled: true,
              avatarUrl: student.avatarUrl,
              avatarProxyUrl: `${API}/me/avatar`,
              authToken
            }
          : null,
        fallback: {
          studentName: attemptResult?.studentName || student?.name || 'Student',
          studentEmail: student?.email || '',
          studentMobile: student?.mobile || '',
          examName: attemptResult?.examName || item.examName,
          classNumber: attemptResult?.classNumber || item.classNumber || selectedClass,
          subject: attemptResult?.subject || item.subject,
          totalQuestions: attemptResult?.totalQuestions || attemptReview.length,
          timeTaken: formatDuration(attemptResult?.timeTakenSeconds ?? item.timeTakenSeconds)
        },
        setBusy: setDownloadingPdf,
        setNotice: setActionNotice,
        setError: msg => { if (msg) setError(msg); }
      });
    } catch (err) {
      setDownloadingPdf(false);
      setError(err.message || 'Could not download Result PDF.');
    }
  }

  function goGuestDashboard() {
    setView('selection');
    setAttemptId('');
    setExam([]);
    setExamName('');
    setAnswers({});
    setFlagged({});
    setShowSubmitConfirm(false);
    setResult(null);
    setReview([]);
    setLastTimeTaken(null);
    setActionNotice('');
    setActionError('');
    deadline.current = null;
    examStartedAt.current = null;
  }

  function clearGuestAnswer(targetIdx = index) {
    setAnswers(previous => {
      if (!(targetIdx in previous)) return previous;
      const next = { ...previous };
      delete next[targetIdx];
      return next;
    });
  }

  function toggleGuestFlag(targetIdx = index) {
    setFlagged(previous => {
      const next = { ...previous };
      if (next[targetIdx]) delete next[targetIdx];
      else next[targetIdx] = true;
      return next;
    });
  }

  const activeGuestQ = view === 'exam' ? exam[index] : null;
  const guestSpeechText = activeGuestQ
    ? `Question ${index + 1}. ${activeGuestQ.question}. ${LETTERS.map(l => (activeGuestQ.options?.[l] ? `Option ${l}: ${activeGuestQ.options[l]}` : '')).filter(Boolean).join('. ')}`
    : '';
  const { supported: guestSpeechSupported, speaking: guestSpeaking, toggle: toggleGuestSpeech } = useExamSpeech({
    active: view === 'exam',
    text: guestSpeechText
  });

  useExamKeyboardShortcuts({
    active: view === 'exam' && Boolean(activeGuestQ),
    blocked: showSubmitConfirm || loading,
    questionCount: exam.length,
    index,
    setIndex,
    onToggleFlag: toggleGuestFlag,
    onSelectLetter: letter => {
      if (!activeGuestQ?.options?.[letter]) return;
      setAnswers(previous => ({ ...previous, [index]: nextOptionAnswerValue(previous[index], letter, activeGuestQ.questionType) }));
    }
  });

  useExamCountdown({
    active: view === 'exam',
    remainingSeconds: remaining,
    deadlineRef: deadline,
    onExpire: payload => {
      if (payload?.tickSeconds !== undefined) {
        setMinutes(Math.floor(payload.tickSeconds / 60));
        setSeconds(payload.tickSeconds % 60);
        return;
      }
      setMinutes(0);
      setSeconds(0);
      if (!deadlineAlertShown.current) {
        deadlineAlertShown.current = true;
      }
      if (examAutoSubmit) {
        submitExam({ autoSubmitted: true });
      }
    }
  });

  return <main className="guest-page">
    <header className={`landing-header${headerScrolled ? ' landing-header-scrolled' : ''}${headerHidden ? ' header-hidden' : ''}`}>
      <button type="button" className="guest-back guest-brand" onClick={() => (view === 'selection' ? onBack() : goGuestDashboard())} title={view === 'selection' ? 'Back to portal' : 'Back to Guest Dashboard'}><span className="guest-brand-arrow">←</span><img src={olympIqLogo} alt="OlympIQ" /><span>OlympIQ</span></button>
      <div className="landing-header-actions"><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div>
    </header>
    <section className={`guest-content${view === 'exam' ? ' guest-exam-wide' : ''}`}>
      {view === 'selection' && <>
        <div className="eyebrow">NO LOGIN REQUIRED</div>
        <h1>Start a guest exam</h1>
        <p className="muted">Choose a class and subject. You will see the result immediately after submission.</p>
        <div className="guest-selection">
          <label>Class
            <span className="select-control">
              <select value={selectedClass} onChange={event => handleGuestClassSelect(event.target.value)}>
                <option value="">Select class</option>
                {classes.map(classNumber => <option key={classNumber} value={classNumber}>Class {classNumber}{classCounts[classNumber] ? ` (${classCounts[classNumber]} tests)` : ''}</option>)}
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>
          <ClassPillsBar
            items={classes}
            classCounts={classCounts}
            selectedClass={selectedClass}
            onSelect={handleGuestClassSelect}
          />
          <label>Subject
            <span className="select-control">
              <select value={selectedSubject} onChange={event => setSelectedSubject(event.target.value)} disabled={loading || !selectedClass}>
                <option value="">{loading ? 'Loading mock tests…' : 'Select mock test / subject'}</option>
                {availableSubjects.map(item => (
                  <option key={item.testId || item.subject} value={item.testId || item.subject}>
                    {item.testName || item.subject} ({item.count} Qs){item.accessType === 'premium' ? ' (Premium 🔒)' : ' (Free)'}
                  </option>
                ))}
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>
          {loading && !actionLoader && selectedClass && <InlineLoader text={`Loading Class ${selectedClass} mock tests…`} />}
          {error && <div className="error">{error}</div>}
          <button className="primary full" disabled={!selectedClass || !selectedSubject || loading} onClick={startExam}>
            {loading ? 'Loading…' : 'Start guest exam'}
          </button>
        </div>
        {(guestIncorrectPool.length > 0 || guestBookmarks.length > 0) && <div className="dashboard-quick-practice">
          {guestIncorrectPool.length > 0 && <button type="button" className="secondary" onClick={handleGuestPracticeIncorrect}>
            Practice Incorrect Questions ({guestIncorrectPool.length})
          </button>}
          <button type="button" className="secondary" onClick={() => setShowBookmarks(true)}>
            ★ Bookmark Questions ({guestBookmarks.length})
          </button>
        </div>}
        <ExamHistorySection
          history={guestHistory}
          subtitle="Attempts in this session"
          onReviewAttempt={reviewGuestAttempt}
          onRetakeAttempt={item => setRetakeTarget({ examName: item.examName, subject: item.subject, classNumber: item.classNumber || selectedClass })}
        />
      </>}

      {view === 'premium-gate' && <PremiumUpgradeGate
        test={lockedTest}
        isAuthenticated={false}
        onLogin={() => onRequireAuth?.(selectedClass, selectedSubject)}
        onBack={() => { setLockedTest(null); setView('selection'); }}
      />}

      {view === 'exam' && exam[index] && <>
        <button
          type="button"
          className="back exam-back-link"
          onClick={() => {
            if (Object.keys(answers).length === 0 || confirm('Leave this test and return to Guest Exam selection? Your current answers will not be submitted.')) {
              goGuestDashboard();
            }
          }}
        >
          ← Back to Guest Exam
        </button>
        <div className="exam-header">
          <div className="exam-header-info">
            <div className="eyebrow">{selectedSubject.toUpperCase()} · CLASS {selectedClass}</div>
            <h1>Question {index + 1}<span className="muted"> / {exam.length}</span></h1>
          </div>
          <ExamTimerBadge minutes={minutes} seconds={seconds} urgent={remaining <= 60} />
        </div>
        <div className="progress"><span style={{ width: `${((index + 1) / exam.length) * 100}%` }} /></div>
        <div className="exam-workspace">
          <div className="exam-main-col">
            <div className="question-card">
              <div className="question-meta">
                <span>QUESTION {index + 1}{exam[index].questionType === 'multi_mcq' ? ' · MULTIPLE ANSWERS' : ''}</span>
                <span>{exam[index].marks || 1} mark(s){Number(exam[index].negativeMarks) > 0 ? ` · -${exam[index].negativeMarks} neg` : ''}</span>
              </div>
              <ExamQuestionUtilityBar
                speechSupported={guestSpeechSupported}
                speaking={guestSpeaking}
                onToggleSpeech={toggleGuestSpeech}
                isFlagged={Boolean(flagged[index])}
                onToggleFlag={() => toggleGuestFlag(index)}
                hasAnswer={Boolean(String(answers[index] ?? '').trim())}
                onClearAnswer={() => clearGuestAnswer(index)}
              />
              <h2>{exam[index].question}</h2>
              {exam[index].imageUrl && <div className="exam-question-media"><img src={exam[index].imageUrl} alt="Question visual" /></div>}
              {exam[index].diagramUrl && <div className="exam-question-media"><img src={exam[index].diagramUrl} alt="Question diagram" /></div>}
              <div className="options">{LETTERS.map(letter => {
                const selectedHere = isLetterSelected(answers[index], letter);
                return <button type="button" key={letter} className={`option ${selectedHere ? 'selected' : ''}`} onClick={() => setAnswers(previous => ({ ...previous, [index]: nextOptionAnswerValue(previous[index], letter, exam[index].questionType) }))}>
                  <span className="letter">{letter}</span><span>{exam[index].options[letter]}</span>{selectedHere && <b>✓</b>}
                </button>;
              })}</div>
            </div>
            {error && <div className="error">{error}</div>}
            <div className="exam-controls">
              <button className="secondary" disabled={index === 0} onClick={() => setIndex(value => value - 1)}>← Previous</button>
              <span>{Object.keys(answers).filter(k => Boolean(String(answers[k] ?? '').trim())).length} of {exam.length} answered</span>
              {index < exam.length - 1
                ? <button className="primary" onClick={() => setIndex(value => value + 1)}>Next →</button>
                : <button className="primary" disabled={loading} onClick={() => setShowSubmitConfirm(true)}>{loading ? 'Checking…' : 'Submit & see result'}</button>}
            </div>
          </div>
          <ExamQuestionPalette
            total={exam.length}
            currentIndex={index}
            answers={answers}
            flagged={flagged}
            onSelect={setIndex}
            onFinishRequest={() => setShowSubmitConfirm(true)}
          />
        </div>
        <ExamSubmitConfirmModal
          open={showSubmitConfirm}
          busy={loading}
          total={exam.length}
          answeredCount={Object.keys(answers).filter(k => Boolean(String(answers[k] ?? '').trim())).length}
          flaggedCount={Object.keys(flagged).filter(k => Boolean(flagged[k])).length}
          onClose={() => setShowSubmitConfirm(false)}
          onConfirm={() => { setShowSubmitConfirm(false); submitExam(); }}
        />
      </>}

      {view === 'practice' && <PracticeSessionView
        questions={practiceQuestions}
        title={practiceMeta.title}
        subtitle={practiceMeta.subtitle}
        bookmarkedIds={guestBookmarkedIds}
        onToggleBookmark={toggleGuestBookmark}
        onBackToResult={result ? () => setView(practiceMeta.returnView || 'result') : null}
        onBackToDashboard={goGuestDashboard}
        backLabel="Back to Guest Exam"
      />}

      {view === 'result' && result && <div className="guest-result">
        {result.percentage >= 80 && result.percentage <= 100 && <ConfettiCelebration />}
        <div className="result-top-bar">
          <button
            type="button"
            className="result-close-btn"
            onClick={() => { goGuestDashboard(); onNavigate?.('practice-hub'); }}
            aria-label="Close and go to Practice page"
          >
            <span aria-hidden="true">✕</span>
            <span>Close</span>
          </button>
        </div>
        <div className="result-icon">✓</div>
        <div className="eyebrow">GUEST EXAM COMPLETE</div>
        <h1>{result.percentage >= 60 ? 'Nice work!' : 'Great effort!'}</h1>
        <ResultSummaryCard
          result={result}
          performanceConfig={performanceConfig}
          fallback={{
            studentName: 'Guest Student',
            examName,
            classNumber: selectedClass,
            subject: selectedSubject,
            totalQuestions: exam.length,
            timeTakenSeconds: lastTimeTaken
          }}
        />
        <ReviewPracticeActions
          incorrectCount={(review || []).filter(item => item.status === 'incorrect').length || guestIncorrectPool.length}
          bookmarkCount={guestBookmarks.length}
          downloadingPdf={downloadingPdf}
          loadingPractice={false}
          onDownloadPdf={triggerGuestPdf}
          onRetake={() => { setRetakeError(''); setRetakeTarget({ examName, subject: selectedSubject, classNumber: selectedClass }); }}
          onReviewAll={handleGuestReviewAll}
          onPracticeIncorrect={handleGuestPracticeIncorrect}
          onOpenBookmarks={() => setShowBookmarks(true)}
          onBackToDashboard={goGuestDashboard}
          backLabel="Back to Guest Exam"
          notice={actionNotice}
          actionError={actionError}
        />
        <PerformanceAnalysisSection
          analytics={buildFallbackAnalytics(result, {
            subject: selectedSubject,
            totalQuestions: exam.length,
            timeTakenSeconds: lastTimeTaken
          })}
          subtitle="This guest exam attempt"
        />
        <AnswerReviewSection
          review={review}
          bookmarkedIds={guestBookmarkedIds}
          onToggleBookmark={toggleGuestBookmark}
          reviewCommand={reviewCommand}
          emptyFallbackMessage="Per-question answer review is unavailable for this summary."
        />
        <div className="guest-result-actions">
          <button type="button" className="primary retake-btn" onClick={() => { setRetakeError(''); setRetakeTarget({ examName, subject: selectedSubject, classNumber: selectedClass }); }}>↻ Retake Test</button>
          <button type="button" className="action-outline-accent pdf-cta-btn" disabled={downloadingPdf} onClick={triggerGuestPdf}>{downloadingPdf ? 'Preparing PDF…' : '⤓ Download Result PDF'}</button>
          <button type="button" className="action-ghost" onClick={goGuestDashboard}>← Back to Guest Exam</button>
          <button type="button" className="action-ghost" onClick={onBack}>Back to portal</button>
        </div>
        <ExamHistorySection
          history={guestHistory}
          currentAttemptId={result.attemptId || attemptId}
          subtitle="Attempts in this session"
          onReviewAttempt={reviewGuestAttempt}
          onRetakeAttempt={item => { setRetakeError(''); setRetakeTarget({ examName: item.examName, subject: item.subject, classNumber: item.classNumber || selectedClass }); }}
        />
      </div>}
      <AppFooter onNavigate={onNavigate || (() => onBack?.())} onOpenAdmin={onOpenAdmin} />
    </section>
    <RetakeConfirmModal
      open={Boolean(retakeTarget)}
      examName={retakeTarget?.examName || examName}
      subject={retakeTarget?.subject || selectedSubject}
      classNumber={retakeTarget?.classNumber || selectedClass}
      busy={retaking}
      error={retakeError}
      onCancel={() => { setRetakeError(''); setRetakeTarget(null); }}
      onConfirm={confirmRetake}
    />
    <BookmarkedQuestionsModal
      open={showBookmarks}
      bookmarks={guestBookmarks}
      incorrectFromCurrent={(review || []).filter(item => item.status === 'incorrect')}
      onBookmarkAllIncorrect={bookmarkAllGuestIncorrect}
      onRemoveBookmark={toggleGuestBookmark}
      onPracticeBookmarks={() => {
        setShowBookmarks(false);
        setPracticeQuestions(guestBookmarks.map(item => normalizePracticeQuestion(item)));
        setPracticeMeta({ title: 'Practice Bookmarked Questions', subtitle: 'Bookmarked Questions', returnView: result ? 'result' : 'selection' });
        setView('practice');
      }}
      onClose={() => setShowBookmarks(false)}
    />
    <ActionLoaderOverlay
      open={Boolean(actionLoader) || retaking || downloadingPdf}
      branded={downloadingPdf}
      title={downloadingPdf ? 'Preparing your Result PDF…' : actionLoader === 'submitting' ? 'Checking your guest exam…' : 'Loading mock test questions…'}
      subtitle={downloadingPdf ? 'Crafting OlympIQ letterhead, score summary & answer review…' : 'Please wait a moment while data loads from the server.'}
    />
  </main>;
}

function Landing({
  navPage = 'home',
  onSelectPage,
  practiceHubInit = { mode: 'topic', olympiad: 'all', seq: 0 },
  prepLaunchTarget = null,
  onOpenPrepLesson,
  onOpenMode,
  onOpenSofOlympiad,
  classes,
  classCounts = {},
  selectedClass,
  onClassChange,
  subjects,
  applicableOlympiads = [],
  selectedSubject,
  onSubjectChange,
  loading,
  error,
  classesError,
  onRetryClasses,
  onContinue,
  onStartPractising,
  onGuest,
  onGuestWithTest,
  onOpenPlans,
  theme,
  onToggleTheme,
  onOpenAdmin,
  onOpenAdminSubscriptions,
  onOpenAdminPortal
}) {
  const { headerScrolled, headerHidden } = useHeaderScrolled();

  const classPillsNode = <ClassPillsBar
    items={classes}
    classCounts={classCounts}
    selectedClass={selectedClass}
    onSelect={onClassChange}
  />;
  const landingFooterNode = <AppFooter
    onNavigate={onSelectPage}
    onOpenAdmin={onOpenAdmin}
    onOpenAdminSubscriptions={onOpenAdminSubscriptions}
    onOpenAdminPortal={onOpenAdminPortal}
  />;

  return <main className="landing-page portal-shell">
    <PortalTopNav
      activePage={navPage}
      onSelectPage={onSelectPage}
      onLogin={onContinue}
      onOpenPlans={onOpenPlans}
      onOpenGuest={onGuest}
      theme={theme}
      onToggleTheme={onToggleTheme}
      headerScrolled={headerScrolled}
      headerHidden={headerHidden}
    />
    <div className="portal-main-container">
      {navPage === 'home' && (
        <PortalHomeHero
          classes={classes}
          classCounts={classCounts}
          selectedClass={selectedClass}
          onClassChange={onClassChange}
          subjects={subjects}
          selectedSubject={selectedSubject}
          onSubjectChange={onSubjectChange}
          loading={loading}
          error={error}
          classesError={classesError}
          onRetryClasses={onRetryClasses}
          onContinue={onContinue}
          onStartPractising={onStartPractising}
          onChooseMode={onOpenMode}
          onGuest={onGuest}
          onOpenSofGuide={() => onSelectPage('sof-guide')}
          heroImageSrc={theme === 'light' ? pencilFlightLight : pencilFlight}
          classPillsNode={classPillsNode}
          loaderNode={loading && selectedClass ? <InlineLoader text={`Loading Class ${selectedClass} mock tests…`} /> : null}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'about' && (
        <AboutPage
          classes={classes}
          onOpenPractice={() => onOpenMode('topic')}
          onOpenPlans={onOpenPlans}
          onOpenSof={() => onSelectPage('sof-guide')}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'sof-guide' && (
        <SofGuidePage
          applicableOlympiads={applicableOlympiads}
          selectedClass={selectedClass}
          subjects={subjects}
          onOpenPracticeOlympiad={onOpenSofOlympiad}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'prep-guide' && (
        <PrepGuidePage
          classes={classes}
          selectedClass={selectedClass}
          onClassChange={onClassChange}
          onOpenHome={() => onSelectPage('home')}
          onOpenMode={(mode, cls) => {
            if (cls) onClassChange?.(String(cls));
            onOpenMode(mode);
          }}
          launchTarget={prepLaunchTarget}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'practice-hub' && (
        <PracticeHubPage
          key={`pub-practice-${practiceHubInit.seq}`}
          initialOlympiad={practiceHubInit.olympiad}
          classes={classes}
          classCounts={classCounts}
          selectedClass={selectedClass}
          onClassChange={onClassChange}
          subjects={subjects}
          applicableOlympiads={applicableOlympiads}
          loading={loading}
          onOpenMode={onOpenMode}
          onStartGuest={item => onGuestWithTest?.(selectedClass, item?.testId || item?.subject || '')}
          classPillsNode={classPillsNode}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'topic-practice' && (
        <TopicPracticePage
          classes={classes}
          classCounts={classCounts}
          selectedClass={selectedClass}
          onClassChange={onClassChange}
          subjects={subjects}
          loading={loading}
          onStartGuest={item => onGuestWithTest?.(selectedClass, item?.testId || item?.subject || '')}
          onOpenHome={() => onSelectPage('home')}
          onOpenPracticeHub={() => onSelectPage('practice-hub')}
          onOpenPrepLesson={onOpenPrepLesson}
          classPillsNode={classPillsNode}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'mock-test' && (
        <MockTestPage
          classes={classes}
          classCounts={classCounts}
          selectedClass={selectedClass}
          onClassChange={onClassChange}
          subjects={subjects}
          loading={loading}
          onStartGuest={item => onGuestWithTest?.(selectedClass, item?.testId || item?.subject || '')}
          onOpenHome={() => onSelectPage('home')}
          onOpenPracticeHub={() => onSelectPage('practice-hub')}
          classPillsNode={classPillsNode}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'previous-year' && (
        <PreviousYearPage
          classes={classes}
          classCounts={classCounts}
          selectedClass={selectedClass}
          onClassChange={onClassChange}
          subjects={subjects}
          loading={loading}
          onStartGuest={item => onGuestWithTest?.(selectedClass, item?.testId || item?.subject || '')}
          onOpenHome={() => onSelectPage('home')}
          onOpenPracticeHub={() => onSelectPage('practice-hub')}
          classPillsNode={classPillsNode}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'performance' && (
        <PerformancePage
          selectedClass={selectedClass}
          subjects={subjects}
          onLogin={onContinue}
          onOpenGuest={onGuest}
          onOpenPractice={() => onOpenMode('mock')}
          footerNode={landingFooterNode}
        />
      )}
      {navPage === 'parent' && (
        <ParentPage
          onOpenPlans={onOpenPlans}
          onOpenPerformance={() => onSelectPage('performance')}
          onLogin={onContinue}
          footerNode={landingFooterNode}
        />
      )}
    </div>
    <ScrollTopFab />
  </main>;
}

const VALID_PORTAL_PAGES = new Set([
  'home', 'about', 'sof-guide', 'prep-guide', 'practice-hub',
  'topic-practice', 'mock-test', 'previous-year', 'performance', 'parent'
]);
const ROUTE_STORAGE_KEY = 'examly_last_route';

function readInitialRouteState(preferHashOnly = false) {
  let raw = '';
  try {
    const hash = window.location.hash.replace(/^#\/?/, '').trim();
    if (hash) {
      raw = hash.split('?')[0];
    } else if (!preferHashOnly) {
      raw = sessionStorage.getItem(ROUTE_STORAGE_KEY) || localStorage.getItem(ROUTE_STORAGE_KEY) || '';
    }
  } catch {}
  if (raw === 'plans' || raw === 'guest' || raw === 'login' || raw === 'admin') {
    return { overlay: raw, navPage: 'home' };
  }
  if (VALID_PORTAL_PAGES.has(raw)) {
    return { overlay: '', navPage: raw };
  }
  return { overlay: '', navPage: 'home' };
}

function App() {
  const initialRoute = useRef(null);
  if (!initialRoute.current) initialRoute.current = readInitialRouteState();
  const lastSyncedHashRef = useRef('');
  const { headerScrolled, headerHidden } = useHeaderScrolled();
  const [theme, setTheme] = useState(() => localStorage.getItem('examly_theme') === 'dark' ? 'dark' : 'light');
  const [student, setStudent] = useState(null);
  const [showAuth, setShowAuth] = useState(() => initialRoute.current.overlay === 'login');
  const [showGuest, setShowGuest] = useState(() => initialRoute.current.overlay === 'guest');
  const [navPage, setNavPage] = useState(() => initialRoute.current.navPage);
  const [practiceHubInit, setPracticeHubInit] = useState({ mode: 'topic', olympiad: 'all', seq: 0 });
  const [prepLaunchTarget, setPrepLaunchTarget] = useState({ classNumber: '', subjectId: 'maths', chapterName: '', seq: 0 });
  const [guestLaunchMeta, setGuestLaunchMeta] = useState({ classNumber: '', subject: '' });
  const [classes, setClasses] = useState([]);
  const [catalogClasses, setCatalogClasses] = useState([]);
  const [classCounts, setClassCounts] = useState({});
  const [selectedClass, setSelectedClass] = useState(() => {
    try { return localStorage.getItem('examly_selected_class') || ''; }
    catch { return ''; }
  });
  const [selectedLandingSubject, setSelectedLandingSubject] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [subjectPoints, setSubjectPoints] = useState([]);
  const [dashboardAnalytics, setDashboardAnalytics] = useState(null);
  const [examHistory, setExamHistory] = useState([]);
  const [previousIncorrectCount, setPreviousIncorrectCount] = useState(0);
  const [bookmarks, setBookmarks] = useState([]);
  const [practiceQuestions, setPracticeQuestions] = useState([]);
  const [practiceMeta, setPracticeMeta] = useState({ title: 'Practice Incorrect Questions', subtitle: 'Incorrect Questions', returnView: 'result' });
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [reviewCommand, setReviewCommand] = useState({ filter: 'all', expandAll: true, seq: 0 });
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [includePhotoInPdf, setIncludePhotoInPdf] = useState(false);
  const [showAccountDrawer, setShowAccountDrawer] = useState(false);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [view, setView] = useState(() => {
    const token = localStorage.getItem('examly_token');
    return initialRoute.current.overlay === 'plans' && token ? 'plans' : 'subjects';
  });
  const [attemptId, setAttemptId] = useState('');
  const [subject, setSubject] = useState('');
  const [examName, setExamName] = useState('');
  const [exam, setExam] = useState([]);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [index, setIndex] = useState(0);
  const [minutes, setMinutes] = useState(15);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState(null);
  const [review, setReview] = useState([]);
  const [lastTimeTaken, setLastTimeTaken] = useState(null);
  const [retakeTarget, setRetakeTarget] = useState(null);
  const [retaking, setRetaking] = useState(false);
  const [retakeError, setRetakeError] = useState('');
  const [reviewingAttemptId, setReviewingAttemptId] = useState('');
  const [performanceConfig, setPerformanceConfig] = useState(DEFAULT_PERFORMANCE_CONFIG);
  const [showAdminConfig, setShowAdminConfig] = useState(false);
  const [showAdminSubscriptions, setShowAdminSubscriptions] = useState(false);
  const [showAdminPortal, setShowAdminPortal] = useState(() => initialRoute.current.overlay === 'admin');
  const [applicableOlympiads, setApplicableOlympiads] = useState([]);
  const [selectedOlympiadFilter, setSelectedOlympiadFilter] = useState('all');
  const [activeTestId, setActiveTestId] = useState('');
  const [examInstructions, setExamInstructions] = useState('');
  const [examNegativeMarks, setExamNegativeMarks] = useState(0);
  const [examAutoSubmit, setExamAutoSubmit] = useState(true);
  const [showPaymentHistory, setShowPaymentHistory] = useState(false);
  const [showPublicPlans, setShowPublicPlans] = useState(() => {
    const token = localStorage.getItem('examly_token');
    return initialRoute.current.overlay === 'plans' && !token;
  });
  const [postLoginView, setPostLoginView] = useState('');
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    const active = Boolean(student) && (view === 'exam' || view === 'practice');
    document.documentElement.classList.toggle('exam-focus-active', active);
    return () => document.documentElement.classList.remove('exam-focus-active');
  }, [student, view]);
  const [availablePremiumTests, setAvailablePremiumTests] = useState([]);
  const [lockedTest, setLockedTest] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(localStorage.getItem('examly_token')));
  const [loading, setLoading] = useState(false);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesAttempt, setClassesAttempt] = useState(1);
  const [classesError, setClassesError] = useState('');
  const [error, setError] = useState('');
  const [startingExam, setStartingExam] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submissionStarted = useRef(false);
  const deadline = useRef(null);
  const deadlineAlertShown = useRef(false);
  const examStartedAt = useRef(null);
  const subjectsAbortRef = useRef(null);
  const subjectsRequestSeqRef = useRef(0);

  const remaining = minutes * 60 + seconds;
  const current = exam[index];
  const answered = Object.keys(answers).filter(k => Boolean(String(answers[k] ?? '').trim())).length;
  const flaggedCount = Object.keys(flagged).filter(k => Boolean(flagged[k])).length;
  const bookmarkedIds = new Set(bookmarks.map(item => String(item.questionId)));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('examly_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!selectedClass) return;
    try { localStorage.setItem('examly_selected_class', String(selectedClass)); }
    catch {}
  }, [selectedClass]);

  const activeRouteSlug = showAdminPortal
    ? 'admin'
    : !student
      ? (showPublicPlans ? 'plans' : showGuest ? 'guest' : showAuth ? 'login' : navPage)
      : (view === 'plans' ? 'plans' : view === 'subjects' ? navPage : '');

  useEffect(() => {
    if (authChecking || !activeRouteSlug) return;
    try {
      sessionStorage.setItem(ROUTE_STORAGE_KEY, activeRouteSlug);
      localStorage.setItem(ROUTE_STORAGE_KEY, activeRouteSlug);
    } catch {}
    const nextHash = `#${activeRouteSlug}`;
    if (window.location.hash !== nextHash) {
      lastSyncedHashRef.current = nextHash;
      window.location.hash = nextHash;
    }
  }, [authChecking, activeRouteSlug]);

  useEffect(() => {
    const handleHashChange = () => {
      const currentHash = window.location.hash;
      if (currentHash && currentHash === lastSyncedHashRef.current) {
        lastSyncedHashRef.current = '';
        return;
      }
      const next = readInitialRouteState(true);
      setShowAdminPortal(next.overlay === 'admin');
      if (!student) {
        setShowPublicPlans(next.overlay === 'plans');
        setShowGuest(next.overlay === 'guest');
        setShowAuth(next.overlay === 'login');
        if (!next.overlay) setNavPage(next.navPage);
      } else {
        setShowPublicPlans(false);
        setShowGuest(false);
        setShowAuth(false);
        if (next.overlay === 'plans') {
          setView('plans');
        } else if (next.overlay !== 'admin') {
          setView('subjects');
          setNavPage(next.navPage);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [student]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view]);

  useEffect(() => {
    const updateRainbowBorder = event => {
      if (!(event.target instanceof Element)) return;
      let element = event.target;
      while (element) {
        if (element.matches(RAINBOW_HOVER_SELECTOR)) {
          const rect = element.getBoundingClientRect();
          if (rect.width && rect.height) {
            const x = Math.max(0, Math.min(event.clientX - rect.left, rect.width));
            const y = Math.max(0, Math.min(event.clientY - rect.top, rect.height));
            const distances = [x, rect.width - x, y, rect.height - y];
            let edgeX = x;
            let edgeY = y;
            const nearestEdge = Math.min(...distances);
            if (nearestEdge === distances[0]) edgeX = 0;
            else if (nearestEdge === distances[1]) edgeX = rect.width;
            else if (nearestEdge === distances[2]) edgeY = 0;
            else edgeY = rect.height;
            const angle = (Math.atan2(edgeY - rect.height / 2, edgeX - rect.width / 2) * 180 / Math.PI + 450) % 360;
            element.style.setProperty('--pointer-angle', `${angle}deg`);
          }
        }
        element = element.parentElement;
      }
    };

    document.addEventListener('pointermove', updateRainbowBorder, { passive: true });
    return () => document.removeEventListener('pointermove', updateRainbowBorder);
  }, []);

  function toggleTheme() {
    setTheme(current => current === 'dark' ? 'light' : 'dark');
  }

  async function loadSubjects(targetClass = selectedClass) {
    if (!targetClass) {
      setLoading(false);
      return;
    }
    subjectsAbortRef.current?.abort();
    const controller = new AbortController();
    subjectsAbortRef.current = controller;
    const reqId = ++subjectsRequestSeqRef.current;
    setLoading(true);
    setError('');
    try {
      const [subjectData, dashboardData] = await Promise.all([
        request(`/subjects?class=${encodeURIComponent(targetClass)}`, { signal: controller.signal, timeoutMs: 20000 }),
        student ? request(`/dashboard?class=${encodeURIComponent(targetClass)}`, { signal: controller.signal, timeoutMs: 20000 }) : Promise.resolve({ subjects: [] })
      ]);
      if (reqId !== subjectsRequestSeqRef.current) return;
      const nextSubjects = Array.isArray(subjectData?.subjects) ? subjectData.subjects : [];
      setSubjects(nextSubjects);
      const nextOlympiads = Array.isArray(subjectData?.olympiads) ? subjectData.olympiads : [];
      setApplicableOlympiads(nextOlympiads);
      setSelectedOlympiadFilter(curr => (curr === 'all' || nextOlympiads.some(o => o.code === curr) ? curr : 'all'));
      setSubjectPoints(dashboardData?.subjects || []);
      setDashboardAnalytics(dashboardData?.analytics || null);
      setExamHistory(dashboardData?.examHistory || []);
      setPreviousIncorrectCount(Number(dashboardData?.previousIncorrectCount || 0));
      if (dashboardData?.subscription !== undefined) setSubscription(dashboardData.subscription);
      if (Array.isArray(dashboardData?.availablePremiumTests)) setAvailablePremiumTests(dashboardData.availablePremiumTests);
      setSelectedLandingSubject(current => nextSubjects.some(item => (item.testId || item.subject) === current || item.subject === current) ? current : '');
    }
    catch (err) {
      if (err?.name === 'AbortError' && reqId !== subjectsRequestSeqRef.current) return;
      if (reqId === subjectsRequestSeqRef.current) {
        setError(err?.name === 'AbortError' ? 'Loading mock tests timed out. Please try clicking the class again.' : err.message);
      }
    }
    finally {
      if (reqId === subjectsRequestSeqRef.current) setLoading(false);
    }
  }

  function selectDashboardClass(nextValue, { clearSubject = false } = {}) {
    const normalized = String(nextValue || '');
    if (!normalized) {
      subjectsAbortRef.current?.abort();
      subjectsRequestSeqRef.current += 1;
      setSelectedClass('');
      setSelectedLandingSubject('');
      setSubjects([]);
      setError('');
      setLoading(false);
      return;
    }
    if (normalized === selectedClass) {
      if (!subjects.length && !loading) loadSubjects(normalized);
      return;
    }
    if (clearSubject) setSelectedLandingSubject('');
    setSubjects([]);
    setError('');
    setSelectedClass(normalized);
  }

  async function loadClasses() {
    setClassesLoading(true);
    setClassesError('');
    for (let attempt = 1; attempt <= CLASS_LOAD_MAX_ATTEMPTS; attempt += 1) {
      setClassesAttempt(attempt);
      try {
        const data = await request('/classes');
        setClasses(data.classes || []);
        setCatalogClasses(Array.isArray(data.catalogClasses) ? data.catalogClasses : []);
        setClassCounts(data.classCounts || {});
        setSelectedClass(current => data.classes.some(value => String(value) === current)
          ? current
          : String(data.classes[0] || ''));
        setClassesLoading(false);
        return;
      } catch (err) {
        const retryable = !err.status || err.status === 429 || err.status >= 500;
        if (!retryable || attempt === CLASS_LOAD_MAX_ATTEMPTS) {
          setClassesError(err.message);
          setClassesLoading(false);
          return;
        }
        await new Promise(resolve => setTimeout(resolve, attempt * 2000));
      }
    }
  }

  async function refreshSubscription() {
    if (!localStorage.getItem('examly_token')) return;
    try {
      const data = await request('/subscription/me');
      setSubscription(data.subscription || null);
      await loadSubjects();
    } catch {}
  }

  useEffect(() => {
    const token = localStorage.getItem('examly_token');
    if (!token) { setAuthChecking(false); return; }
    request('/me').then(data => {
      setStudent(data.student);
      setSubscription(data.subscription || null);
      setShowAuth(false);
      setShowGuest(false);
      setShowPublicPlans(false);
    }).catch(() => localStorage.removeItem('examly_token')).finally(() => setAuthChecking(false));
  }, []);

  useEffect(() => {
    loadClasses();
    preloadLogoDataUrl(olympIqLogo);
    request('/config/performance')
      .then(data => {
        if (Array.isArray(data?.thresholds) && data.thresholds.length) {
          setPerformanceConfig({
            examNameTemplate: data.examNameTemplate || DEFAULT_PERFORMANCE_CONFIG.examNameTemplate,
            thresholds: data.thresholds
          });
        }
      })
      .catch(() => {});
  }, []);
  useEffect(() => { if (selectedClass) loadSubjects(); }, [student, selectedClass]);

  useEffect(() => {
    if (!student) { setBookmarks([]); return; }
    request('/bookmarks')
      .then(data => setBookmarks(data.bookmarks || []))
      .catch(() => {});
  }, [student]);

  async function toggleBookmark(item) {
    const questionId = String(item?.questionId || item?.id || '').trim();
    if (!questionId) return;
    try {
      const data = await request('/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ questionId })
      });
      setBookmarks(data.bookmarks || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function bookmarkAllIncorrect() {
    const ids = (review || []).filter(item => item.status === 'incorrect').map(item => item.questionId).filter(Boolean);
    if (!ids.length) return;
    try {
      const data = await request('/bookmarks/bulk', {
        method: 'POST',
        body: JSON.stringify({ questionIds: ids })
      });
      setBookmarks(data.bookmarks || []);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleReviewAllAnswers() {
    setActionNotice('');
    setReviewCommand(prev => ({ filter: 'all', expandAll: true, seq: prev.seq + 1 }));
    setTimeout(() => {
      document.getElementById('answer-review-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  }

  async function handlePracticeIncorrect({ fromDashboard = false } = {}) {
    setActionNotice('');
    setActionError('');
    const currentIncorrect = !fromDashboard
      ? (review || [])
          .filter(item => item.status === 'incorrect')
          .map(item => ({
            questionId: String(item.questionId),
            classNumber: Number(selectedClass),
            subject,
            question: item.question,
            options: item.options,
            correctOption: item.correctOption,
            correctAnswer: item.correctAnswer,
            explanation: item.explanation,
            marks: item.maxMarks || 1
          }))
      : [];

    if (currentIncorrect.length) {
      setPracticeQuestions(currentIncorrect);
      setPracticeMeta({
        title: 'Practice Incorrect Questions',
        subtitle: `${subject} · Missed Questions`,
        returnView: 'result'
      });
      setView('practice');
      return;
    }

    setPracticeLoading(true);
    try {
      const query = selectedClass ? `?class=${selectedClass}` : '';
      const data = await request(`/practice/incorrect${query}`);
      const list = data.questions || [];
      if (!list.length) {
        if (fromDashboard) setError('Great job! You have no previous incorrect questions to practice.');
        else setActionNotice('Great job! You have no incorrect questions to practice right now.');
        return;
      }
      setPracticeQuestions(list);
      setPracticeMeta({
        title: 'Practice Incorrect Questions',
        subtitle: `Class ${selectedClass} · Previous Incorrect Answers`,
        returnView: fromDashboard ? 'subjects' : 'result'
      });
      setView('practice');
    } catch (err) {
      if (fromDashboard) setError(err.message);
      else setActionError(err.message || 'Could not load previous incorrect questions.');
    } finally {
      setPracticeLoading(false);
    }
  }

  function triggerStudentPdf() {
    const authToken = localStorage.getItem('examly_token') || '';
    runResultPdfDownload({
      result,
      review,
      performanceConfig,
      studentAvatar: includePhotoInPdf && student?.avatarUrl
        ? {
            enabled: true,
            avatarUrl: student.avatarUrl,
            avatarProxyUrl: `${API}/me/avatar`,
            authToken
          }
        : null,
      fallback: {
        studentName: student?.name || 'Student',
        studentEmail: student?.email || '',
        studentMobile: student?.mobile || '',
        examName,
        classNumber: selectedClass,
        subject,
        totalQuestions: exam.length,
        timeTaken: formatDuration(lastTimeTaken)
      },
      setBusy: setDownloadingPdf,
      setNotice: setActionNotice,
      setError: setActionError
    });
  }

  async function downloadHistoryAttemptPdf(item) {
    if (!item?.attemptId || downloadingPdf) return;
    setDownloadingPdf(true);
    setActionNotice('');
    setActionError('');
    try {
      const data = await request(`/attempts/${encodeURIComponent(item.attemptId)}`);
      const attemptResult = data.result || item;
      const attemptReview = data.review || [];
      const authToken = localStorage.getItem('examly_token') || '';
      await runResultPdfDownload({
        result: attemptResult,
        review: attemptReview,
        performanceConfig,
        studentAvatar: includePhotoInPdf && student?.avatarUrl
          ? {
              enabled: true,
              avatarUrl: student.avatarUrl,
              avatarProxyUrl: `${API}/me/avatar`,
              authToken
            }
          : null,
        fallback: {
          studentName: attemptResult?.studentName || student?.name || 'Student',
          studentEmail: student?.email || '',
          studentMobile: student?.mobile || '',
          examName: attemptResult?.examName || item.examName,
          classNumber: attemptResult?.classNumber || item.classNumber || selectedClass,
          subject: attemptResult?.subject || item.subject,
          totalQuestions: attemptResult?.totalQuestions || attemptReview.length,
          timeTaken: formatDuration(attemptResult?.timeTakenSeconds ?? item.timeTakenSeconds)
        },
        setBusy: setDownloadingPdf,
        setNotice: setActionNotice,
        setError: msg => { if (msg) setError(msg); }
      });
    } catch (err) {
      setDownloadingPdf(false);
      setError(err.message || 'Could not download Result PDF.');
    }
  }

  function goBackToDashboard() {
    setView('subjects');
    setAttemptId('');
    setExam([]);
    setExamName('');
    setAnswers({});
    setFlagged({});
    setShowSubmitConfirm(false);
    setResult(null);
    setReview([]);
    setLastTimeTaken(null);
    setActionNotice('');
    setActionError('');
    deadline.current = null;
    examStartedAt.current = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    loadSubjects();
  }

  function closeResultToPractice() {
    goBackToDashboard();
    setNavPage('practice-hub');
  }

  function clearStudentAnswer(targetIdx = index) {
    setAnswers(prev => {
      if (!(targetIdx in prev)) return prev;
      const next = { ...prev };
      delete next[targetIdx];
      return next;
    });
  }

  function toggleStudentFlag(targetIdx = index) {
    setFlagged(prev => {
      const next = { ...prev };
      if (next[targetIdx]) delete next[targetIdx];
      else next[targetIdx] = true;
      return next;
    });
  }

  function openPrepLessonTarget(chapterName, subjectId = 'maths', cls = selectedClass) {
    if (cls && String(cls) !== String(selectedClass)) {
      selectDashboardClass(cls, { clearSubject: !student });
    }
    setPrepLaunchTarget(prev => ({
      classNumber: String(cls || selectedClass || 5),
      subjectId: subjectId || 'maths',
      chapterName: chapterName || '',
      seq: prev.seq + 1
    }));
    setNavPage('prep-guide');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function beginExam(name, targetClass = selectedClass, testId = '') {
    if (!name || startingExam) return;
    const resolvedClass = targetClass || selectedClass;
    setStartingExam(true);
    setError('');
    try {
      const testQuery = testId ? `&testId=${encodeURIComponent(testId)}` : '';
      const data = await request(`/exam/${encodeURIComponent(name)}?class=${resolvedClass}${testQuery}`);
      if (!data.questions.length) throw new Error('There are no questions for this subject yet.');
      submissionStarted.current = false;
      deadline.current = null;
      deadlineAlertShown.current = false;
      examStartedAt.current = null;
      setLastTimeTaken(null);
      setActionNotice('');
      setLockedTest(null);
      setSelectedClass(String(resolvedClass));
      setActiveTestId(data.testId || testId || '');
      setExamInstructions(data.instructions || '');
      setExamNegativeMarks(Number(data.negativeMarks || 0));
      setExamAutoSubmit(data.autoSubmit !== false);
      setAttemptId(data.attemptId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      setSubject(name); setExamName(data.examName || `${name} Exam`); setExam(data.questions); setAnswers({}); setFlagged({}); setShowSubmitConfirm(false); setIndex(0); setResult(null); setReview([]);
      setMinutes(data.durationMinutes || 5); setSeconds(0); setView('instructions');
    } catch (err) {
      if (err.code === 'PREMIUM_REQUIRED') {
        const meta = subjects.find(item => (testId ? item.testId === testId : item.subject === name)) || err.data?.test || { subject: name, classNumber: Number(resolvedClass) };
        if (err.data?.subscription) setSubscription(err.data.subscription);
        setLockedTest(meta);
        setView('premium-gate');
        return;
      }
      setError(err.message);
    } finally {
      setStartingExam(false);
    }
  }

  async function retakeTest() {
    const targetSubject = retakeTarget?.subject || subject;
    const targetClass = retakeTarget?.classNumber || selectedClass;
    if (!targetSubject || !targetClass || retaking) return;
    setRetaking(true);
    setRetakeError('');
    setError('');
    try {
      const data = await request(`/exam/${encodeURIComponent(targetSubject)}?class=${targetClass}`);
      if (!data.questions.length) throw new Error('There are no questions for this subject yet.');
      submissionStarted.current = false;
      deadline.current = null;
      deadlineAlertShown.current = false;
      examStartedAt.current = Date.now();
      setSelectedClass(String(targetClass));
      setSubject(targetSubject);
      setLastTimeTaken(null);
      setActionNotice('');
      setActionError('');
      setAttemptId(data.attemptId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      setExamName(data.examName || `${targetSubject} Exam`);
      setExam(data.questions);
      setAnswers({});
      setFlagged({});
      setShowSubmitConfirm(false);
      setIndex(0);
      setResult(null);
      setReview([]);
      setMinutes(data.durationMinutes || 5);
      setSeconds(0);
      setRetakeTarget(null);
      setView('exam');
    } catch (err) {
      if (err.code === 'PREMIUM_REQUIRED') {
        const meta = subjects.find(item => item.subject === targetSubject) || err.data?.test || { subject: targetSubject, classNumber: Number(targetClass) };
        if (err.data?.subscription) setSubscription(err.data.subscription);
        setRetakeTarget(null);
        setLockedTest(meta);
        setView('premium-gate');
        return;
      }
      setRetakeError(err.message || 'Could not start a new exam attempt.');
    } finally {
      setRetaking(false);
    }
  }

  async function reviewAttempt(item) {
    if (!item?.attemptId || reviewingAttemptId) return;
    setReviewingAttemptId(item.attemptId);
    setError('');
    setActionError('');
    try {
      const data = await request(`/attempts/${encodeURIComponent(item.attemptId)}`);
      const nextResult = data.result;
      if (nextResult?.classNumber) setSelectedClass(String(nextResult.classNumber));
      if (nextResult?.subject) setSubject(nextResult.subject);
      setAttemptId(nextResult?.attemptId || item.attemptId);
      setExamName(nextResult?.examName || item.examName || `${item.subject} Exam`);
      setExam([]);
      setAnswers({});
      setFlagged({});
      setShowSubmitConfirm(false);
      setResult(nextResult);
      setReview(data.review || []);
      setLastTimeTaken(nextResult?.timeTakenSeconds ?? item.timeTakenSeconds ?? null);
      setActionNotice('');
      setView('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Could not load that exam attempt.');
    } finally {
      setReviewingAttemptId('');
    }
  }

  async function submitExam({ autoSubmitted = false } = {}) {
    if (submissionStarted.current || submitting || !exam.length) return;
    submissionStarted.current = true;
    setSubmitting(true); setError('');
    const elapsedSeconds = examStartedAt.current ? Math.max(0, Math.round((Date.now() - examStartedAt.current) / 1000)) : null;
    setLastTimeTaken(elapsedSeconds);
    try {
      const data = await request('/exam/submit', {
        method: 'POST', body: JSON.stringify({
          attemptId,
          testId: activeTestId,
          subject,
          class: Number(selectedClass),
          timeTakenSeconds: elapsedSeconds,
          answers: exam.map((q, i) => ({ questionId: q.id, selected: answers[i] || '' }))
        })
      });
      setResult(data.result);
      setReview(data.review || []);
      setActionNotice(autoSubmitted ? 'Time ended — your exam was submitted automatically.' : '');
      setExamHistory(prev => {
        const nextId = data.result?.attemptId || attemptId;
        if (nextId && prev.some(entry => entry.attemptId === nextId)) return prev;
        return [data.result, ...prev];
      });
      setView('result');
    } catch (err) {
      submissionStarted.current = false;
      setError(err.message);
    }
    finally { setSubmitting(false); }
  }

  useExamCountdown({
    active: view === 'exam',
    remainingSeconds: remaining,
    deadlineRef: deadline,
    onExpire: payload => {
      if (payload?.tickSeconds !== undefined) {
        setMinutes(Math.floor(payload.tickSeconds / 60));
        setSeconds(payload.tickSeconds % 60);
        return;
      }
      setMinutes(0);
      setSeconds(0);
      if (!deadlineAlertShown.current) {
        deadlineAlertShown.current = true;
      }
      if (examAutoSubmit) {
        submitExam({ autoSubmitted: true });
      }
    }
  });

  function logout() {
    localStorage.removeItem('examly_token');
    examStartedAt.current = null;
    setStudent(null); setShowAuth(false); setShowPublicPlans(false); setShowAccountDrawer(false); setPostLoginView(''); setView('subjects'); setAttemptId(''); setExam([]); setExamName(''); setAnswers({}); setFlagged({}); setShowSubmitConfirm(false); setResult(null); setReview([]); setLastTimeTaken(null); setIncludePhotoInPdf(false); setDashboardAnalytics(null); setExamHistory([]); setPreviousIncorrectCount(0); setBookmarks([]); setPracticeQuestions([]); setShowBookmarks(false); setRetakeTarget(null); setReviewingAttemptId(''); setSubscription(null); setAvailablePremiumTests([]); setLockedTest(null); setShowPaymentHistory(false);
  }

  const activeStudentQ = student && view === 'exam' ? exam[index] : null;
  const studentSpeechText = activeStudentQ
    ? `Question ${index + 1}. ${activeStudentQ.question}. ${LETTERS.map(l => (activeStudentQ.options?.[l] ? `Option ${l}: ${activeStudentQ.options[l]}` : '')).filter(Boolean).join('. ')}`
    : '';
  const { supported: studentSpeechSupported, speaking: studentSpeaking, toggle: toggleStudentSpeech } = useExamSpeech({
    active: Boolean(student) && view === 'exam',
    text: studentSpeechText
  });

  useExamKeyboardShortcuts({
    active: Boolean(student) && view === 'exam' && Boolean(activeStudentQ),
    blocked: showSubmitConfirm || submitting,
    questionCount: exam.length,
    index,
    setIndex,
    onToggleFlag: toggleStudentFlag,
    onSelectLetter: letter => {
      if (!activeStudentQ?.options?.[letter]) return;
      setAnswers(prev => ({ ...prev, [index]: nextOptionAnswerValue(prev[index], letter, activeStudentQ.questionType) }));
    }
  });

  if ((classesLoading && classes.length === 0) || authChecking) return <div className="loading-screen" role="status" aria-live="polite">
    <span className="loading-spinner" aria-hidden="true" />
    <strong>{classesAttempt === 1 ? 'Connecting to the exam server…' : `Waking up the server… retry ${classesAttempt} of ${CLASS_LOAD_MAX_ATTEMPTS}`}</strong>
    <span>This can take a little longer if the server has been idle.</span>
  </div>;

  const adminModal = <>
    <AdminThresholdModal
      open={showAdminConfig}
      initialConfig={performanceConfig}
      onClose={() => setShowAdminConfig(false)}
      onSaved={updated => setPerformanceConfig(updated)}
    />
    <AdminSubscriptionModal
      open={showAdminSubscriptions}
      request={request}
      onClose={() => setShowAdminSubscriptions(false)}
      onDataUpdated={() => {
        loadClasses();
        if (student) {
          refreshSubscription();
        } else if (selectedClass) {
          loadSubjects();
        }
      }}
    />
  </>;

  if (showAdminPortal) return <AdminPortal
    apiBase={API}
    request={request}
    theme={theme}
    onToggleTheme={toggleTheme}
    onBack={() => {
      setShowAdminPortal(false);
      loadClasses();
      if (student) refreshSubscription();
      else if (selectedClass) loadSubjects();
    }}
    onCatalogUpdated={() => {
      loadClasses();
      if (student) refreshSubscription();
      else if (selectedClass) loadSubjects();
    }}
  />;

  if (!student) return <>
    {showPublicPlans
      ? <main className="app-shell">
          <header className={`topbar${headerScrolled ? ' topbar-scrolled' : ''}${headerHidden ? ' header-hidden' : ''}`}>
            <BrandLogo onClick={() => setShowPublicPlans(false)} label="Back to OlympIQ Portal" />
            <div className="user-area">
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
              <button type="button" className="secondary" onClick={() => { setShowPublicPlans(false); setPostLoginView('plans'); setShowAuth(true); }}>Login / Register</button>
            </div>
          </header>
          <SubscriptionPlansPage
            request={request}
            student={null}
            subscription={null}
            onRequireAuth={() => { setShowPublicPlans(false); setPostLoginView('plans'); setShowAuth(true); }}
            onBack={() => setShowPublicPlans(false)}
            footerNode={<AppFooter
              onNavigate={page => { setShowPublicPlans(false); setNavPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              onOpenAdmin={() => setShowAdminConfig(true)}
              onOpenAdminSubscriptions={() => setShowAdminSubscriptions(true)}
              onOpenAdminPortal={() => setShowAdminPortal(true)}
            />}
          />
          <ScrollTopFab />
        </main>
      : showGuest
      ? <GuestExam
          classes={classes}
          classCounts={classCounts}
          initialClass={guestLaunchMeta.classNumber}
          initialSubject={guestLaunchMeta.subject}
          subjects={subjects}
          theme={theme}
          onToggleTheme={toggleTheme}
          onBack={() => { setShowGuest(false); setGuestLaunchMeta({ classNumber: '', subject: '' }); }}
          onNavigate={page => { setShowGuest(false); setGuestLaunchMeta({ classNumber: '', subject: '' }); setNavPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          onRequireAuth={(cls, subj) => {
            setShowGuest(false);
            if (cls) setSelectedClass(String(cls));
            if (subj) setSelectedLandingSubject(subj);
            setPostLoginView('plans');
            setShowAuth(true);
          }}
          performanceConfig={performanceConfig}
          onOpenAdmin={() => setShowAdminConfig(true)}
        />
      : showAuth
        ? <Auth
            onLogin={studentData => {
              setStudent(studentData);
              setShowAuth(false);
              setNavPage('home');
              if (postLoginView === 'plans') {
                setPostLoginView('');
                setView('plans');
              } else if (selectedLandingSubject) {
                const matched = subjects.find(item => (item.testId || item.subject) === selectedLandingSubject || item.subject === selectedLandingSubject);
                beginExam(matched?.subject || selectedLandingSubject, selectedClass, matched?.testId || '');
              }
            }}
            onBack={() => { setShowAuth(false); setPostLoginView(''); }}
            onNavigate={page => { setShowAuth(false); setPostLoginView(''); setNavPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenAdmin={() => setShowAdminConfig(true)}
          />
        : <Landing
          navPage={navPage}
          onSelectPage={page => { setNavPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          practiceHubInit={practiceHubInit}
          prepLaunchTarget={prepLaunchTarget}
          onOpenPrepLesson={openPrepLessonTarget}
          onOpenMode={mode => {
            const pageMap = { topic: 'topic-practice', mock: 'mock-test', pyq: 'previous-year' };
            setNavPage(pageMap[mode] || 'practice-hub');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenSofOlympiad={code => {
            setPracticeHubInit(prev => ({ mode: 'mock', olympiad: code, seq: prev.seq + 1 }));
            setNavPage('practice-hub');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          classes={classes}
          classCounts={classCounts}
          selectedClass={selectedClass}
          onClassChange={value => selectDashboardClass(value, { clearSubject: true })}
          subjects={subjects}
          applicableOlympiads={applicableOlympiads}
          selectedSubject={selectedLandingSubject}
          onSubjectChange={setSelectedLandingSubject}
          loading={loading}
          error={error}
          classesError={classesError}
          onRetryClasses={loadClasses}
          onContinue={() => setShowAuth(true)}
          onStartPractising={() => {
            if (selectedLandingSubject) {
              setGuestLaunchMeta({ classNumber: selectedClass, subject: selectedLandingSubject });
              setShowGuest(true);
            } else {
              setPracticeHubInit(prev => ({ mode: 'topic', olympiad: 'all', seq: prev.seq + 1 }));
              setNavPage('practice-hub');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          onGuest={() => { setGuestLaunchMeta({ classNumber: selectedClass, subject: selectedLandingSubject }); setShowGuest(true); }}
          onGuestWithTest={(cls, subj) => { setGuestLaunchMeta({ classNumber: String(cls || selectedClass), subject: subj || '' }); setShowGuest(true); }}
          onOpenPlans={() => setShowPublicPlans(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAdmin={() => setShowAdminConfig(true)}
          onOpenAdminSubscriptions={() => setShowAdminSubscriptions(true)}
          onOpenAdminPortal={() => setShowAdminPortal(true)}
        />}
    {adminModal}
    <ActionLoaderOverlay
      open={startingExam}
      title="Loading mock test questions…"
      subtitle="Preparing instructions and questions for your exam."
    />
  </>;

  function selectAuthenticatedNav(nextPage) {
    if (view === 'exam' && answered > 0 && !confirm('Leave this test and switch page? Your current answers will not be submitted.')) {
      return;
    }
    if (view !== 'subjects') {
      goBackToDashboard();
    }
    setNavPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const backDestinationLabel = NAV_RETURN_LABELS[navPage] || 'Practice';
  const backButtonText = `Back to ${backDestinationLabel}`;

  const dashboardClassPills = <ClassPillsBar
    items={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus) : classes}
    classCounts={classCounts}
    selectedClass={selectedClass}
    showEmpty
    onSelect={val => selectDashboardClass(val, { clearSubject: true })}
  />;
  const appFooterNode = <AppFooter
    onNavigate={selectAuthenticatedNav}
    onOpenAdmin={() => setShowAdminConfig(true)}
    onOpenAdminSubscriptions={() => setShowAdminSubscriptions(true)}
    onOpenAdminPortal={() => setShowAdminPortal(true)}
  />;

  return <main className="app-shell portal-shell">
    <PortalTopNav
      activePage={view === 'subjects' ? navPage : ['instructions', 'exam', 'practice'].includes(view) ? 'practice-hub' : ''}
      onSelectPage={selectAuthenticatedNav}
      student={student}
      subscription={subscription}
      onLogout={logout}
      onOpenAccount={() => setShowAccountDrawer(true)}
      onOpenPlans={() => setView('plans')}
      theme={theme}
      onToggleTheme={toggleTheme}
      headerScrolled={headerScrolled}
      headerHidden={headerHidden}
    />

    {error && <div className="global-error">{error}<button onClick={() => setError('')}>×</button></div>}
    {classesError && <div className="global-error" role="alert">{classesError}<button type="button" onClick={loadClasses}>Retry</button></div>}

    {view === 'subjects' && navPage !== 'home' && (
      <div className="portal-main-container">
        {navPage === 'about' && (
          <AboutPage
            classes={classes}
            onOpenPractice={() => setNavPage('topic-practice')}
            onOpenPlans={() => setView('plans')}
            onOpenSof={() => setNavPage('sof-guide')}
            footerNode={appFooterNode}
          />
        )}
        {navPage === 'sof-guide' && (
          <SofGuidePage
            applicableOlympiads={applicableOlympiads}
            selectedClass={selectedClass}
            subjects={subjects}
            onOpenPracticeOlympiad={code => { setPracticeHubInit(prev => ({ mode: 'mock', olympiad: code, seq: prev.seq + 1 })); setNavPage('practice-hub'); }}
            footerNode={appFooterNode}
          />
        )}
        {navPage === 'prep-guide' && (
          <PrepGuidePage
            classes={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus).map(c => c.classNumber) : classes}
            selectedClass={selectedClass}
            onClassChange={val => selectDashboardClass(val)}
            onOpenHome={() => setNavPage('home')}
            onOpenMode={(mode, cls) => {
              if (cls) selectDashboardClass(cls);
              const pageMap = { topic: 'topic-practice', mock: 'mock-test', pyq: 'previous-year' };
              setNavPage(pageMap[mode] || 'practice-hub');
            }}
            launchTarget={prepLaunchTarget}
            footerNode={appFooterNode}
          />
        )}
        {navPage === 'practice-hub' && (
          <PracticeHubPage
            key={`auth-practice-${practiceHubInit.seq}`}
            initialOlympiad={practiceHubInit.olympiad}
            classes={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus).map(c => c.classNumber) : classes}
            classCounts={classCounts}
            selectedClass={selectedClass}
            onClassChange={val => selectDashboardClass(val)}
            subjects={subjects}
            applicableOlympiads={applicableOlympiads}
            loading={loading}
            student={student}
            previousIncorrectCount={previousIncorrectCount}
            bookmarkCount={bookmarks.length}
            practiceLoading={practiceLoading}
            onOpenMode={mode => {
              const pageMap = { topic: 'topic-practice', mock: 'mock-test', pyq: 'previous-year' };
              setNavPage(pageMap[mode] || 'practice-hub');
            }}
            onStartTest={test => beginExam(test.subject, selectedClass, test.testId)}
            onStartIncorrectPractice={() => handlePracticeIncorrect({ fromDashboard: true })}
            onOpenBookmarks={() => setShowBookmarks(true)}
            classPillsNode={dashboardClassPills}
            footerNode={appFooterNode}
          />
        )}
        {navPage === 'topic-practice' && (
          <TopicPracticePage
            classes={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus).map(c => c.classNumber) : classes}
            classCounts={classCounts}
            selectedClass={selectedClass}
            onClassChange={val => selectDashboardClass(val)}
            subjects={subjects}
            loading={loading}
            student={student}
            examHistory={examHistory}
            onStartTest={test => beginExam(test.subject, selectedClass, test.testId)}
            onOpenHome={() => setNavPage('home')}
            onOpenPracticeHub={() => setNavPage('practice-hub')}
            onOpenPrepLesson={openPrepLessonTarget}
            classPillsNode={dashboardClassPills}
            footerNode={appFooterNode}
          />
        )}
        {navPage === 'mock-test' && (
          <MockTestPage
            classes={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus).map(c => c.classNumber) : classes}
            classCounts={classCounts}
            selectedClass={selectedClass}
            onClassChange={val => selectDashboardClass(val)}
            subjects={subjects}
            loading={loading}
            student={student}
            examHistory={examHistory}
            onStartTest={test => beginExam(test.subject, selectedClass, test.testId)}
            onOpenHome={() => setNavPage('home')}
            onOpenPracticeHub={() => setNavPage('practice-hub')}
            classPillsNode={dashboardClassPills}
            footerNode={appFooterNode}
          />
        )}
        {navPage === 'previous-year' && (
          <PreviousYearPage
            classes={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus).map(c => c.classNumber) : classes}
            classCounts={classCounts}
            selectedClass={selectedClass}
            onClassChange={val => selectDashboardClass(val)}
            subjects={subjects}
            loading={loading}
            student={student}
            examHistory={examHistory}
            onStartTest={test => beginExam(test.subject, selectedClass, test.testId)}
            onOpenHome={() => setNavPage('home')}
            onOpenPracticeHub={() => setNavPage('practice-hub')}
            classPillsNode={dashboardClassPills}
            footerNode={appFooterNode}
          />
        )}
        {navPage === 'performance' && (
          <PerformancePage
            student={student}
            selectedClass={selectedClass}
            subjects={subjects}
            subjectPoints={subjectPoints}
            examHistory={examHistory}
            onOpenPractice={() => { setPracticeHubInit(prev => ({ mode: 'mock', olympiad: 'all', seq: prev.seq + 1 })); setNavPage('practice-hub'); }}
            footerNode={appFooterNode}
          >
            {dashboardClassPills}
            {loading ? (
              <DataLoaderCard title={`Loading Class ${selectedClass} analytics…`} />
            ) : (
              <>
                <MembershipSummaryCard
                  subscription={subscription}
                  availablePremiumTests={availablePremiumTests}
                  onOpenPlans={() => setView('plans')}
                  onOpenHistory={() => setShowPaymentHistory(true)}
                  onStartPremiumTest={test => beginExam(test.subject, test.classNumber, test.testId)}
                />
                <div className="performance-points-section">
                  <div className="section-head">
                    <div className="section-head-lead">
                      <span className="perf-head-icon tone-blue"><NavIcon name="award" size={17} /></span>
                      <h2>Your points by subject</h2>
                      {selectedClass && <span className="points-class-badge">Class {selectedClass}</span>}
                    </div>
                    <span>Cumulative points</span>
                  </div>
                  {(() => {
                    const classAttemptCounts = new Map();
                    for (const item of examHistory) {
                      const cls = Number(item?.classNumber);
                      if (Number.isInteger(cls) && cls >= 1 && cls <= 12) {
                        classAttemptCounts.set(cls, (classAttemptCounts.get(cls) || 0) + 1);
                      }
                    }
                    const currentHasSubmissions = subjectPoints.some(item => Number(item?.exams || 0) > 0);
                    const otherClasses = Array.from(classAttemptCounts.entries())
                      .filter(([cls]) => String(cls) !== String(selectedClass))
                      .sort((a, b) => a[0] - b[0]);
                    if (otherClasses.length === 0 || currentHasSubmissions) return null;
                    return (
                      <div className="cross-class-hint-banner">
                        <div className="cross-class-hint-copy">
                          <span className="perf-head-icon tone-orange sm"><NavIcon name="sparkles" size={14} /></span>
                          <span>No saved attempts in <strong>Class {selectedClass}</strong> yet — jump to your active class results:</span>
                        </div>
                        <div className="cross-class-hint-pills">
                          {otherClasses.map(([cls, count]) => (
                            <button
                              key={cls}
                              type="button"
                              className="cross-class-jump-btn"
                              onClick={() => selectDashboardClass(String(cls))}
                            >
                              <span>Class {cls} ({count} {count === 1 ? 'attempt' : 'attempts'})</span>
                              <span aria-hidden="true">→</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                  {subjects.length > 0 && <div className="points-grid">{[...new Set(subjects.map(s => s.subject))].map((subjectName, idx) => {
                    const score = subjectPoints.find(item => item.subject === subjectName);
                    return <div className="points-card" key={subjectName}>
                      <div className="points-card-top">
                        <span className={`points-card-icon tone-${['blue', 'teal', 'orange', 'purple'][idx % 4]}`}>
                          <NavIcon name={subjectVisualIcon(subjectName)} size={15} />
                        </span>
                        <span className="points-subject">{subjectName}</span>
                      </div>
                      <strong>{score?.points ?? 0}<small> / {score?.totalPoints ?? 0} pts</small></strong>
                      <span className="points-attempts"><NavIcon name="check" size={11} /> {score?.exams ?? 0} submissions</span>
                    </div>;
                  })}</div>}
                </div>
                <StudentTrophyRoom examHistory={examHistory} bookmarkCount={bookmarks.length} />
                {dashboardAnalytics && <PerformanceAnalysisSection analytics={dashboardAnalytics} subtitle={`Class ${selectedClass} cumulative performance`} />}
                {(previousIncorrectCount > 0 || bookmarks.length > 0) && <div className="dashboard-quick-practice">
                  {previousIncorrectCount > 0 && <button type="button" className="action-outline-accent practice-cta-btn" disabled={practiceLoading} onClick={() => handlePracticeIncorrect({ fromDashboard: true })}>
                    <NavIcon name="refresh" size={15} />
                    <span>{practiceLoading ? 'Loading practice…' : `Practice Incorrect Questions (${previousIncorrectCount})`}</span>
                  </button>}
                  <button type="button" className="secondary bookmark-cta-btn" onClick={() => setShowBookmarks(true)}>
                    <NavIcon name="bookmark" size={15} />
                    <span>Bookmark Questions ({bookmarks.length})</span>
                  </button>
                </div>}
                <ExamHistorySection
                  history={examHistory}
                  subtitle="All saved attempts"
                  onReviewAttempt={reviewAttempt}
                  onRetakeAttempt={item => { setRetakeError(''); setRetakeTarget({ examName: item.examName, subject: item.subject, classNumber: item.classNumber || selectedClass }); }}
                  reviewingAttemptId={reviewingAttemptId}
                />
              </>
            )}
          </PerformancePage>
        )}
        {navPage === 'parent' && (
          <ParentPage
            student={student}
            subscription={subscription}
            examHistory={examHistory}
            dashboardAnalytics={dashboardAnalytics}
            onOpenPlans={() => setView('plans')}
            onOpenPerformance={() => setNavPage('performance')}
            footerNode={appFooterNode}
          />
        )}
      </div>
    )}

    {view === 'subjects' && navPage === 'home' && <div className="portal-main-container">
      <PortalHomeHero
        bannerEyebrow={`YOUR NEXT STEP · WELCOME BACK, ${student.name.split(' ')[0].toUpperCase()}`}
        bannerSecondaryLabel="Interactive Lessons →"
        onBannerSecondary={() => setNavPage('prep-guide')}
        classes={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus).map(c => c.classNumber) : classes}
        classCounts={classCounts}
        selectedClass={selectedClass}
        onClassChange={val => selectDashboardClass(val, { clearSubject: true })}
        subjects={subjects}
        selectedSubject={selectedLandingSubject}
        onSubjectChange={setSelectedLandingSubject}
        loading={loading}
        error={error}
        classesError={classesError}
        onRetryClasses={loadClasses}
        onContinue={() => {
          const picked = subjects.find(item => (item.testId || item.subject) === selectedLandingSubject || item.subject === selectedLandingSubject) || subjects[0];
          if (picked) beginExam(picked.subject, selectedClass, picked.testId);
          else setNavPage('mock-test');
        }}
        onStartPractising={() => setNavPage('topic-practice')}
        onChooseMode={mode => {
          const pageMap = { topic: 'topic-practice', mock: 'mock-test', pyq: 'previous-year' };
          setNavPage(pageMap[mode] || 'practice-hub');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSofGuide={() => { setNavPage('sof-guide'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        heroImageSrc={theme === 'light' ? pencilFlightLight : pencilFlight}
        classPillsNode={dashboardClassPills}
        loaderNode={loading && selectedClass ? <InlineLoader text={`Loading Class ${selectedClass} mock tests…`} /> : null}
        footerNode={appFooterNode}
      />
    </div>}

    {view === 'plans' && <SubscriptionPlansPage
      request={request}
      student={student}
      subscription={subscription}
      onRefreshSubscription={refreshSubscription}
      onOpenPaymentHistory={() => setShowPaymentHistory(true)}
      onBack={() => { setView('subjects'); loadSubjects(); }}
      footerNode={appFooterNode}
    />}

    {view === 'premium-gate' && <PremiumUpgradeGate
      test={lockedTest}
      subscription={subscription}
      isAuthenticated
      onUpgrade={() => setView('plans')}
      onBack={() => { setLockedTest(null); setView('subjects'); }}
      footerNode={appFooterNode}
    />}

    {view === 'instructions' && <section className="content instructions-content">
      <button type="button" className="back" onClick={goBackToDashboard}>← {backButtonText}</button>
      <div className="eyebrow">EXAM INSTRUCTIONS</div>
      <h1>{examName || subject}</h1>
      <div className="instructions-grid">
        <div className="instruction-card instructions-summary-card">
          <div className="instructions-spec-rows">
            <div className="instruction-line"><span>Questions</span><strong>{exam.length} MCQs</strong></div>
            <div className="instruction-line"><span>Duration</span><strong>{minutes} minutes</strong></div>
            <div className="instruction-line"><span>Negative Marking</span><strong>{examNegativeMarks > 0 ? `-${examNegativeMarks} per wrong answer` : 'No negative marking'}</strong></div>
            <div className="instruction-line"><span>Timer Behavior</span><strong>{examAutoSubmit ? 'Auto-submits when timer ends' : 'Manual submit enabled'}</strong></div>
          </div>
          <p className="instructions-note">{examInstructions || 'The timer starts only after you press Start Exam. Read each question carefully before submitting.'}</p>
        </div>
        <aside className="instructions-checklist-card">
          <div className="eyebrow">BEFORE YOU BEGIN</div>
          <h2>Quick Exam Tips</h2>
          <ul className="instructions-tips-list">
            <li><span>1</span><p>Keep rough paper and a pencil ready before clicking <strong>Start Exam</strong>.</p></li>
            <li><span>2</span><p>Use the <strong>Question Palette</strong> to jump to any question — unattempted tiles stay outlined in orange.</p></li>
            <li><span>3</span><p>Your answers are auto-evaluated securely by the server right upon submission.</p></li>
            <li><span>4</span><p>Review explanations, analytics, and download your <strong>Result PDF</strong> immediately after finishing.</p></li>
          </ul>
        </aside>
      </div>
      <div className="instructions-start-wrap">
        <div className="instructions-launch-copy">
          <strong>Ready when you are!</strong>
          <span>{exam.length} MCQs · {minutes} minutes · Timer starts only when you press Start Exam</span>
        </div>
        <button type="button" className="primary instructions-start-btn" onClick={() => { examStartedAt.current = Date.now(); setView('exam'); }}>
          <span>Start Exam</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
      {appFooterNode}
    </section>}

    {view === 'exam' && current && <section className="content exam-content">
      <button
        type="button"
        className="back exam-back-link"
        onClick={() => {
          if (answered === 0 || confirm(`Leave this test and go back to ${backDestinationLabel}? Your current answers will not be submitted.`)) {
            goBackToDashboard();
          }
        }}
      >
        ← {backButtonText}
      </button>
      <div className="exam-header">
        <div className="exam-header-info">
          <div className="eyebrow">{(examName || subject).toUpperCase()}</div>
          <h1>Question {index + 1}<span className="muted"> / {exam.length}</span></h1>
        </div>
        <ExamTimerBadge minutes={minutes} seconds={seconds} urgent={remaining <= 60} />
      </div>
      <div className="progress"><span style={{ width: `${((index + 1) / exam.length) * 100}%` }} /></div>
      <div className="exam-workspace">
        <div className="exam-main-col">
          <div className="question-card">
            <div className="question-meta">
              <span>QUESTION {index + 1}{current.questionType === 'multi_mcq' ? ' · MULTIPLE ANSWERS' : ''}</span>
              <span>{current.marks} mark(s){Number(current.negativeMarks) > 0 ? ` · -${current.negativeMarks} neg` : ''}</span>
            </div>
            <ExamQuestionUtilityBar
              speechSupported={studentSpeechSupported}
              speaking={studentSpeaking}
              onToggleSpeech={toggleStudentSpeech}
              isFlagged={Boolean(flagged[index])}
              onToggleFlag={() => toggleStudentFlag(index)}
              hasAnswer={Boolean(String(answers[index] ?? '').trim())}
              onClearAnswer={() => clearStudentAnswer(index)}
            />
            <h2>{current.question}</h2>
            {current.imageUrl && <div className="exam-question-media"><img src={current.imageUrl} alt="Question visual" /></div>}
            {current.diagramUrl && <div className="exam-question-media"><img src={current.diagramUrl} alt="Question diagram" /></div>}
            <div className="options">{LETTERS.map(letter => {
              const selectedHere = isLetterSelected(answers[index], letter);
              return <button key={letter} className={`option ${selectedHere ? 'selected' : ''}`} onClick={() => setAnswers(prev => ({ ...prev, [index]: nextOptionAnswerValue(prev[index], letter, current.questionType) }))}><span className="letter">{letter}</span><span>{current.options[letter]}</span>{selectedHere && <b>✓</b>}</button>;
            })}</div>
          </div>
          <div className="exam-controls">
            <button className="secondary" disabled={index === 0} onClick={() => setIndex(i => i - 1)}>← Previous</button>
            <span>{answered} of {exam.length} answered</span>
            {index < exam.length - 1
              ? <button className="primary" onClick={() => setIndex(i => i + 1)}>Next →</button>
              : <button className="primary" disabled={submitting} onClick={() => setShowSubmitConfirm(true)}>{submitting ? 'Submitting…' : 'Submit exam'}</button>}
          </div>
        </div>
        <ExamQuestionPalette
          total={exam.length}
          currentIndex={index}
          answers={answers}
          flagged={flagged}
          onSelect={setIndex}
          onFinishRequest={() => setShowSubmitConfirm(true)}
        />
      </div>
      <ExamSubmitConfirmModal
        open={showSubmitConfirm}
        busy={submitting}
        total={exam.length}
        answeredCount={answered}
        flaggedCount={flaggedCount}
        onClose={() => setShowSubmitConfirm(false)}
        onConfirm={() => { setShowSubmitConfirm(false); submitExam(); }}
      />
      {appFooterNode}
    </section>}

    {view === 'practice' && <PracticeSessionView
      questions={practiceQuestions}
      title={practiceMeta.title}
      subtitle={practiceMeta.subtitle}
      bookmarkedIds={bookmarkedIds}
      onToggleBookmark={toggleBookmark}
      onBackToResult={practiceMeta.returnView === 'result' && result ? () => setView('result') : null}
      onBackToDashboard={goBackToDashboard}
      backLabel={backButtonText}
      footerNode={appFooterNode}
    />}

    {view === 'result' && result && <section className="content narrow result-content">
      {result.percentage >= 80 && result.percentage <= 100 && <ConfettiCelebration />}
      <div className="result-top-bar">
        <button
          type="button"
          className="result-close-btn"
          onClick={closeResultToPractice}
          aria-label="Close and go to Practice page"
        >
          <span aria-hidden="true">✕</span>
          <span>Close</span>
        </button>
      </div>
      <div className="result-icon">✓</div><div className="eyebrow">EXAM SUBMITTED</div><h1>Well done, {student.name.split(' ')[0]}.</h1>
      <ResultSummaryCard
        result={result}
        performanceConfig={performanceConfig}
        fallback={{
          studentName: student.name,
          examName,
          classNumber: selectedClass,
          subject,
          totalQuestions: exam.length,
          timeTakenSeconds: lastTimeTaken
        }}
      />
      <ReviewPracticeActions
        incorrectCount={(review || []).filter(item => item.status === 'incorrect').length || previousIncorrectCount}
        bookmarkCount={bookmarks.length}
        downloadingPdf={downloadingPdf}
        loadingPractice={practiceLoading}
        canIncludePhoto={Boolean(student?.avatarUrl)}
        includePhotoInPdf={includePhotoInPdf}
        onToggleIncludePhoto={setIncludePhotoInPdf}
        onDownloadPdf={triggerStudentPdf}
        onRetake={() => { setRetakeError(''); setRetakeTarget({ examName, subject, classNumber: selectedClass }); }}
        onReviewAll={handleReviewAllAnswers}
        onPracticeIncorrect={() => handlePracticeIncorrect({ fromDashboard: false })}
        onOpenBookmarks={() => setShowBookmarks(true)}
        onBackToDashboard={goBackToDashboard}
        backLabel={backButtonText}
        notice={actionNotice}
        actionError={actionError}
      />
      <PerformanceAnalysisSection
        analytics={buildFallbackAnalytics(result, {
          subject,
          totalQuestions: exam.length,
          timeTakenSeconds: lastTimeTaken
        })}
        subtitle="This exam attempt"
      />
      <AnswerReviewSection
        review={review}
        bookmarkedIds={bookmarkedIds}
        onToggleBookmark={toggleBookmark}
        reviewCommand={reviewCommand}
        emptyFallbackMessage="Summary restored from saved records. Detailed per-question review is recorded for newly submitted attempts."
      />
      <p className="muted small">Your result has been saved to the administrator&apos;s results Excel file.</p>
      <div className="result-actions">
        <button type="button" className="primary retake-btn" onClick={() => { setRetakeError(''); setRetakeTarget({ examName, subject, classNumber: selectedClass }); }}>↻ Retake Test</button>
        <button type="button" className="action-outline-accent pdf-cta-btn" disabled={downloadingPdf} onClick={triggerStudentPdf}>{downloadingPdf ? 'Preparing PDF…' : '⤓ Download Result PDF'}</button>
        <button type="button" className="action-ghost" onClick={goBackToDashboard}>← {backButtonText}</button>
      </div>
      <ExamHistorySection
        history={examHistory}
        currentAttemptId={result.attemptId || attemptId}
        subtitle="All saved attempts"
        onReviewAttempt={reviewAttempt}
        onRetakeAttempt={item => { setRetakeError(''); setRetakeTarget({ examName: item.examName, subject: item.subject, classNumber: item.classNumber || selectedClass }); }}
        reviewingAttemptId={reviewingAttemptId}
      />
      {appFooterNode}
    </section>}
    <RetakeConfirmModal
      open={Boolean(retakeTarget)}
      examName={retakeTarget?.examName || examName}
      subject={retakeTarget?.subject || subject}
      classNumber={retakeTarget?.classNumber || selectedClass}
      busy={retaking}
      error={retakeError}
      onCancel={() => { setRetakeError(''); setRetakeTarget(null); }}
      onConfirm={retakeTest}
    />
    <BookmarkedQuestionsModal
      open={showBookmarks}
      bookmarks={bookmarks}
      incorrectFromCurrent={(review || []).filter(item => item.status === 'incorrect')}
      onBookmarkAllIncorrect={bookmarkAllIncorrect}
      onRemoveBookmark={toggleBookmark}
      onPracticeBookmarks={() => {
        setShowBookmarks(false);
        setPracticeQuestions(bookmarks);
        setPracticeMeta({
          title: 'Practice Bookmarked Questions',
          subtitle: 'Bookmarked Questions',
          returnView: view === 'result' && result ? 'result' : 'subjects'
        });
        setView('practice');
      }}
      onClose={() => setShowBookmarks(false)}
    />
    <PaymentHistoryModal
      open={showPaymentHistory}
      request={request}
      onClose={() => setShowPaymentHistory(false)}
    />
    <AccountDrawer
      open={showAccountDrawer}
      onClose={() => setShowAccountDrawer(false)}
      student={student}
      onStudentUpdated={updated => setStudent(prev => ({ ...(prev || {}), ...updated }))}
      subscription={subscription}
      examHistory={examHistory}
      classes={catalogClasses.length ? catalogClasses.filter(c => c.activeStatus).map(c => c.classNumber) : classes}
      bookmarksCount={bookmarks.length}
      previousIncorrectCount={previousIncorrectCount}
      includePhotoInPdf={includePhotoInPdf}
      onToggleIncludePhoto={setIncludePhotoInPdf}
      downloadingPdf={downloadingPdf}
      onDownloadAttemptPdf={downloadHistoryAttemptPdf}
      onReviewAttempt={reviewAttempt}
      onOpenPlans={() => setView('plans')}
      onOpenPaymentHistory={() => setShowPaymentHistory(true)}
      onOpenPerformance={() => selectAuthenticatedNav('performance')}
      onOpenBookmarks={() => setShowBookmarks(true)}
      onStartIncorrectPractice={() => handlePracticeIncorrect({ fromDashboard: true })}
      onOpenPractice={() => selectAuthenticatedNav('practice-hub')}
      theme={theme}
      onToggleTheme={toggleTheme}
      onLogout={logout}
      request={request}
    />
    <ScrollTopFab />
    {adminModal}
    <ActionLoaderOverlay
      open={startingExam || submitting || Boolean(reviewingAttemptId) || practiceLoading || retaking || downloadingPdf}
      branded={downloadingPdf}
      title={
        downloadingPdf
          ? 'Preparing your Result PDF…'
          : submitting
            ? 'Checking & saving your exam…'
            : reviewingAttemptId
              ? 'Loading exam result & review…'
              : practiceLoading
                ? 'Loading practice questions…'
                : retaking
                  ? 'Preparing a fresh exam attempt…'
                  : 'Loading mock test questions…'
      }
      subtitle={downloadingPdf ? 'Crafting OlympIQ letterhead, score summary & answer review…' : 'Please wait a moment while data loads from the server.'}
    />
  </main>;
}

export default App;
