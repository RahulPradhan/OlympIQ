import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import olympIqLogo from './assets/logo.png';
import homeBannerBg from './assets/bg_home.png';
import { InteractiveLessonPlayer } from './InteractiveLessonPlayer.jsx';
import { getChaptersForSelection } from './lessonContent.js';

export const PORTAL_NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'about', label: 'About', icon: 'about' },
  { id: 'sof-guide', label: 'SOF Guide', icon: 'sof' },
  { id: 'prep-guide', label: 'Prep Guide', icon: 'prep' },
  { id: 'practice-hub', label: 'Practice', icon: 'practice' },
  { id: 'performance', label: 'Performance', icon: 'performance' },
  { id: 'parent', label: 'Parent', icon: 'parent' }
];

const SOF_OLYMPIAD_GUIDE = [
  {
    code: 'IMO',
    name: 'International Mathematics Olympiad',
    classes: 'Classes 1 to 12',
    duration: '60 Minutes',
    questions: '35 Qs (Cl. 1–4) · 50 Qs (Cl. 5–12)',
    sectionsCount: '4 Sections',
    twoLevel: true,
    focus: 'The International Mathematics Olympiad (IMO) is conducted every year by the Science Olympiad Foundation (SOF) for Classes 1 to 12 in English. It rewards understanding over rote memory—testing reasoning, number sense, and everyday maths beyond the textbook.',
    patternLower: [
      { section: 'Logical Reasoning', q: 10, m: 1 },
      { section: 'Mathematical Reasoning', q: 10, m: 1 },
      { section: 'Everyday Mathematics', q: 10, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 2 }
    ],
    patternUpper: [
      { section: 'Logical Reasoning', q: 15, m: 1 },
      { section: 'Mathematical Reasoning', q: 20, m: 1 },
      { section: 'Everyday Mathematics', q: 10, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 3 }
    ],
    syllabusByClass: {
      1: ['Numbers up to 100', 'Addition & Subtraction', 'Measurement', 'Time & Calendar', 'Money', 'Shapes & Spatial Understanding', 'Data Handling', 'Patterns', 'Logical Reasoning', 'Achievers (HOTS)'],
      2: ['Numbers up to 999', 'Addition & Subtraction', 'Multiplication & Division', 'Halves & Quarters', 'Measurement', 'Time & Calendar', 'Money', 'Shapes & Solids', 'Data Handling', 'Patterns', 'Logical Reasoning', 'Achievers (HOTS)'],
      3: ['Numbers up to 9,999', 'Addition & Subtraction', 'Multiplication & Division', 'Fractions', 'Measurement', 'Time & Calendar', 'Money', 'Shapes & Perimeter', 'Data Handling', 'Patterns', 'Logical Reasoning', 'Achievers (HOTS)'],
      4: ['Large Numbers & Roman Numerals', 'Addition & Subtraction', 'Multiplication & Division', 'Fractions', 'Factors & Multiples', 'Measurement', 'Time & Calendar', 'Money', 'Geometry, Perimeter & Area', 'Data Handling', 'Patterns', 'Logical Reasoning', 'Achievers (HOTS)'],
      5: ['Large Numbers & Roman Numerals', 'Computation Operations', 'Factors & Multiples (HCF/LCM)', 'Fractions & Decimals', 'Measurement & Unitary Method', 'Time, Money & Bills', 'Perimeter, Area, Volume & Angles', 'Symmetry & Data Handling', 'Patterns & Coding', 'Logical Reasoning', 'Achievers (HOTS)'],
      6: ['Knowing Numbers & Whole Numbers', 'Playing with Numbers', 'Integers & Fractions', 'Decimals & Algebra', 'Ratio & Proportion', 'Basic Geometry & Mensuration', 'Symmetry & Data Handling', 'Logical Reasoning', 'Achievers (HOTS)'],
      7: ['Integers & Fractions/Decimals', 'Simple Equations', 'Lines, Angles & Triangles', 'Comparing Quantities', 'Rational Numbers', 'Perimeter & Area', 'Algebraic Expressions & Exponents', 'Logical Reasoning', 'Achievers (HOTS)'],
      8: ['Rational Numbers & Linear Equations', 'Understanding Quadrilaterals', 'Squares, Cubes & Roots', 'Comparing Quantities', 'Algebraic Expressions & Factorization', 'Mensuration & Exponents', 'Direct & Inverse Proportions', 'Logical Reasoning', 'Achievers (HOTS)'],
      9: ['Number Systems & Polynomials', 'Coordinate Geometry & Linear Equations', 'Lines, Angles, Triangles & Quadrilaterals', 'Circles & Heron’s Formula', 'Surface Areas & Volumes', 'Statistics & Probability', 'Logical Reasoning', 'Achievers (HOTS)'],
      10: ['Real Numbers & Polynomials', 'Pair of Linear & Quadratic Equations', 'Arithmetic Progressions & Triangles', 'Coordinate Geometry & Trigonometry', 'Circles & Areas Related to Circles', 'Surface Areas, Volumes & Statistics', 'Probability & Logical Reasoning', 'Achievers (HOTS)']
    }
  },
  {
    code: 'NSO',
    name: 'National Science Olympiad',
    classes: 'Classes 1 to 12',
    duration: '60 Minutes',
    questions: '35 Qs (Cl. 1–4) · 50 Qs (Cl. 5–12)',
    sectionsCount: '3 Sections',
    twoLevel: true,
    focus: 'Conducted annually in English across Classes 1–12, SOF NSO evaluates logical thinking, core scientific inquiry, real-world experiments, and Higher Order Thinking Skills (Achievers Section).',
    patternLower: [
      { section: 'Logical Reasoning', q: 5, m: 1 },
      { section: 'Science', q: 25, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 2 }
    ],
    patternUpper: [
      { section: 'Logical Reasoning', q: 10, m: 1 },
      { section: 'Science (Physics, Chem, Bio)', q: 35, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 3 }
    ],
    syllabusByClass: {
      1: ['Living & Non-living Things', 'Plants & Animals', 'Human Body & Health', 'Good Habits & Safety', 'Air, Water & Weather', 'Sky & Space', 'Logical Reasoning', 'Achievers (HOTS)'],
      2: ['Plants & Animal Habitats', 'Human Organ Systems', 'Food, Housing & Clothing', 'Light, Sound & Force', 'Air, Water & Rocks', 'Our Universe', 'Logical Reasoning', 'Achievers (HOTS)'],
      3: ['Plants & Animals Food Chain', 'Human Body & Matter', 'Force, Work & Energy', 'Earth, Sun & Solar System', 'Soil, Air & Water', 'Logical Reasoning', 'Achievers (HOTS)'],
      4: ['Plant & Animal Adaptations', 'Digestion, Teeth & Microbes', 'Force, Work & Energy', 'Matter & States', 'Earth, Weather & Conservation', 'Logical Reasoning', 'Achievers (HOTS)'],
      5: ['Animals & Reproduction in Plants', 'Nervous & Skeletal System', 'Rocks, Minerals & Natural Disasters', 'Force, Energy & Simple Machines', 'Air, Water & Environment', 'Logical Reasoning', 'Achievers (HOTS)']
    }
  },
  {
    code: 'IEO',
    name: 'International English Olympiad',
    classes: 'Classes 1 to 12',
    duration: '60 Minutes',
    questions: '35 Qs (Cl. 1–4) · 50 Qs (Cl. 5–12)',
    sectionsCount: '4 Sections',
    twoLevel: true,
    focus: 'SOF IEO tests practical English proficiency—grammar accuracy, contextual vocabulary, comprehension inference, and everyday spoken/written expression for Classes 1 to 12.',
    patternLower: [
      { section: 'Word & Structure Knowledge', q: 15, m: 1 },
      { section: 'Reading Comprehension', q: 10, m: 1 },
      { section: 'Spoken & Written Expression', q: 5, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 2 }
    ],
    patternUpper: [
      { section: 'Word & Structure Knowledge', q: 30, m: 1 },
      { section: 'Reading Comprehension', q: 10, m: 1 },
      { section: 'Spoken & Written Expression', q: 5, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 3 }
    ],
    syllabusByClass: {}
  },
  {
    code: 'IGKO',
    name: 'International General Knowledge Olympiad',
    classes: 'Classes 1 to 10',
    duration: '60 Minutes',
    questions: '35 Qs (Cl. 1–4) · 50 Qs (Cl. 5–10)',
    sectionsCount: '4 Sections',
    twoLevel: false,
    focus: 'Single-level exam cultivating curiosity across world geography, Indian heritage, science milestones, current affairs, and life skills for Classes 1–10.',
    patternLower: [
      { section: 'General Awareness', q: 20, m: 1 },
      { section: 'Current Affairs', q: 5, m: 1 },
      { section: 'Life Skills', q: 5, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 2 }
    ],
    patternUpper: [
      { section: 'General Awareness', q: 30, m: 1 },
      { section: 'Current Affairs', q: 10, m: 1 },
      { section: 'Life Skills', q: 5, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 3 }
    ],
    syllabusByClass: {}
  },
  {
    code: 'ISSO',
    name: 'International Social Studies Olympiad',
    classes: 'Classes 3 to 10',
    duration: '60 Minutes',
    questions: '35 Qs (Cl. 3–4) · 50 Qs (Cl. 5–10)',
    sectionsCount: '4 Sections',
    twoLevel: false,
    focus: 'Single-level exam building historical, geographical, civic, and economic understanding through map reading and analytical case questions for Classes 3–10.',
    patternLower: [
      { section: 'History & Culture', q: 10, m: 1 },
      { section: 'Geography', q: 10, m: 1 },
      { section: 'Social & Political Life', q: 10, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 2 }
    ],
    patternUpper: [
      { section: 'History', q: 15, m: 1 },
      { section: 'Geography', q: 15, m: 1 },
      { section: 'Civics & Economics', q: 15, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 3 }
    ],
    syllabusByClass: {}
  },
  {
    code: 'ICO',
    name: 'International Commerce Olympiad',
    classes: 'Classes 11 to 12',
    duration: '60 Minutes',
    questions: '50 Qs (Classes 11–12)',
    sectionsCount: '4 Sections',
    twoLevel: false,
    focus: 'Designed for senior secondary Commerce students (Classes 11–12) covering Accountancy, Business Studies, Economics, and Quantitative Achievers problems.',
    patternLower: null,
    patternUpper: [
      { section: 'Accountancy', q: 15, m: 1 },
      { section: 'Business Studies', q: 15, m: 1 },
      { section: 'Economics', q: 15, m: 1 },
      { section: 'Achievers Section (HOTS)', q: 5, m: 3 }
    ],
    syllabusByClass: {}
  }
];

const PREP_LESSON_SUBJECTS = [
  { id: 'maths', label: 'Mathematics' },
  { id: 'science', label: 'Science' },
  { id: 'english', label: 'English' }
];

const PREP_ROADMAP_BANDS = {
  junior: {
    label: 'Classes 1 – 4 (Foundation)',
    goal: 'Build curiosity, visual pattern spotting, and calm reading habits without test anxiety.',
    weeklyPlan: [
      { day: 'Mon – Wed', task: '15 mins Topic Practice on 1 core chapter (10–15 conceptual MCQs).' },
      { day: 'Thu', task: 'Review explanations of missed questions & bookmark tricky puzzles.' },
      { day: 'Sat', task: '1 timed 20–35 question Mock Test in exam-style mode.' },
      { day: 'Sun', task: 'Parent-child 10-minute discussion of Accuracy & Speed insights.' }
    ]
  },
  middle: {
    label: 'Classes 5 – 8 (Core Builder)',
    goal: 'Strengthen multi-step logic, Everyday Maths/Science application, and Achievers Section accuracy.',
    weeklyPlan: [
      { day: 'Mon – Wed', task: '25 mins Chapter Practice focusing on Medium & Hard reasoning questions.' },
      { day: 'Thu', task: 'Clear the Incorrect Pool via Practice Incorrect Questions mode.' },
      { day: 'Sat', task: 'Full Timed Mock Test + Achievers HOTS drill with time tracking.' },
      { day: 'Sun', task: 'Check Subject-wise Accuracy & Chapter Analytics on Performance page.' }
    ]
  },
  senior: {
    label: 'Classes 9 – 12 (Rank Booster)',
    goal: 'Master high-weightage conceptual traps, negative-marking discipline, and past-paper speed.',
    weeklyPlan: [
      { day: 'Mon – Wed', task: 'Deep Concept & Previous Year Question sets across high-yield topics.' },
      { day: 'Thu', task: 'Zero-error re-attempt of bookmarked & incorrect tough problems.' },
      { day: 'Sat', task: 'Strict 60-minute simulation under exam-like timer pressure.' },
      { day: 'Sun', task: 'Analyze avg time per question (< 55s target) & export Result PDF log.' }
    ]
  }
};

export function NavIcon({ name, size = 16, className = '' }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: `portal-svg-icon ${className}`.trim(),
    'aria-hidden': 'true'
  };

  switch (name) {
    case 'home':
      return <svg {...common}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></svg>;
    case 'about':
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>;
    case 'sof':
      return <svg {...common}><circle cx="12" cy="12" r="9" /><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" /></svg>;
    case 'prep':
    case 'topic':
      return <svg {...common}><path d="M2 5a2 2 0 0 1 2-2h6a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4a2 2 0 0 1-2-2V5Z" /><path d="M22 5a2 2 0 0 0-2-2h-6a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h7a2 2 0 0 0 2-2V5Z" /></svg>;
    case 'practice':
      return <svg {...common}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>;
    case 'performance':
      return <svg {...common}><path d="M4 20h16" /><rect x="6" y="12" width="3" height="5" rx="1" /><rect x="10.5" y="7" width="3" height="10" rx="1" /><rect x="15" y="4" width="3" height="13" rx="1" /></svg>;
    case 'parent':
      return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case 'mock':
      return <svg {...common}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2" /><path d="M9 2h6" /><path d="M12 2v3" /></svg>;
    case 'pyq':
      return <svg {...common}><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" /><path d="M14 2v5h5" /><path d="M9 13h6" /><path d="M9 17h4" /></svg>;
    case 'plans':
      return <svg {...common}><path d="m12 3 2.4 5.2 5.6.8-4 4 1 5.6L12 16l-5 2.6 1-5.6-4-4 5.6-.8L12 3Z" /></svg>;
    case 'shield':
      return <svg {...common}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case 'award':
      return <svg {...common}><circle cx="12" cy="9" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg>;
    case 'layers':
      return <svg {...common}><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 12 12 17 22 12" /><polyline points="2 17 12 22 22 17" /></svg>;
    case 'calendar':
      return <svg {...common}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>;
    case 'check':
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m9 12 2 2 4-4" /></svg>;
    case 'play':
      return <svg {...common}><polygon points="6 4 20 12 6 20 6 4" /></svg>;
    case 'video':
      return <svg {...common}><rect x="2" y="5" width="14" height="14" rx="2.5" /><path d="m16 10 5-3v10l-5-3Z" /></svg>;
    case 'phone':
      return <svg {...common}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.88.33 1.74.63 2.57a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.51-1.21a2 2 0 0 1 2.11-.45c.83.3 1.69.51 2.57.63A2 2 0 0 1 22 16.92Z" /></svg>;
    case 'mail':
      return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
    case 'up':
      return <svg {...common}><path d="M12 19V5" /><path d="m6 11 6-6 6 6" /></svg>;
    case 'menu':
      return <svg {...common}><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></svg>;
    case 'close':
      return <svg {...common}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>;
    case 'lock':
      return <svg {...common}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>;
    case 'bookmark':
      return <svg {...common}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" /></svg>;
    case 'bolt':
      return <svg {...common}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>;
    case 'help':
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7" /><path d="M12 17h.01" /></svg>;
    case 'refresh':
      return <svg {...common}><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" /><path d="M8 16H3v5" /></svg>;
    case 'sparkles':
      return <svg {...common}><path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></svg>;
    case 'download':
      return <svg {...common}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>;
    case 'search':
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
    default:
      return <svg {...common}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

let deferredPwaPrompt = null;
const pwaListeners = new Set();
const installGuideListeners = new Set();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPwaPrompt = e;
    pwaListeners.forEach(fn => fn(e));
  });
  window.addEventListener('appinstalled', () => {
    deferredPwaPrompt = null;
    pwaListeners.forEach(fn => fn(null));
  });
}

function openInstallGuideModal() {
  installGuideListeners.forEach(fn => fn(true));
}

function usePwaInstall() {
  const [promptEvent, setPromptEvent] = useState(deferredPwaPrompt);
  const isStandalone = typeof window !== 'undefined' && (
    window.matchMedia?.('(display-mode: standalone)').matches
    || window.navigator?.standalone === true
  );

  useEffect(() => {
    pwaListeners.add(setPromptEvent);
    setPromptEvent(deferredPwaPrompt);
    return () => { pwaListeners.delete(setPromptEvent); };
  }, []);

  async function install() {
    if (!deferredPwaPrompt) {
      openInstallGuideModal();
      return false;
    }
    try {
      await deferredPwaPrompt.prompt();
      const choice = await deferredPwaPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        deferredPwaPrompt = null;
        pwaListeners.forEach(fn => fn(null));
        return true;
      }
    } catch {}
    return false;
  }

  return [Boolean(promptEvent), install, isStandalone];
}

function InstallAppGuideModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    installGuideListeners.add(setOpen);
    return () => { installGuideListeners.delete(setOpen); };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  const isIos = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const modalNode = (
    <div className="modal-backdrop" role="presentation" onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="modal-card install-guide-modal" role="dialog" aria-modal="true" aria-labelledby="install-guide-title">
        <div className="install-guide-head">
          <img src={olympIqLogo} alt="OlympIQ" />
          <div>
            <div className="eyebrow">OLYMPIQ MOBILE APP</div>
            <h3 id="install-guide-title">Install OlympIQ on your phone</h3>
          </div>
          <button type="button" className="icon-close-btn" onClick={() => setOpen(false)} aria-label="Close install guide">✕</button>
        </div>
        <p className="muted small" style={{ margin: '8px 0 14px' }}>
          Get instant full-screen access from your home screen with offline practice support.
        </p>
        <ol className="install-guide-steps">
          {isIos ? (
            <>
              <li>Tap the <strong>Share (↑)</strong> icon at the bottom of Safari.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
            </>
          ) : (
            <>
              <li>Tap your browser menu <strong>(⋮)</strong> at the top-right corner of Chrome.</li>
              <li>Select <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and tap <strong>Install</strong>.</li>
            </>
          )}
        </ol>
        <button type="button" className="primary" style={{ width: '100%', marginTop: 14 }} onClick={() => setOpen(false)}>
          Got it
        </button>
      </div>
    </div>
  );
  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
}

export function PortalTopNav({
  activePage = 'home',
  onSelectPage,
  student = null,
  subscription = null,
  onLogin,
  onLogout,
  onOpenAccount = null,
  onOpenPlans,
  onOpenGuest,
  theme,
  onToggleTheme,
  headerScrolled = false,
  headerHidden = false
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [canInstallApp, promptInstallApp, isStandaloneApp] = usePwaInstall();

  useEffect(() => {
    setAvatarFailed(false);
  }, [student?.avatarUrl]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleKey = event => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
    };
  }, [mobileMenuOpen]);

  async function triggerInstallApp() {
    setMobileMenuOpen(false);
    await promptInstallApp();
  }

  function pickPage(pageId) {
    setMobileMenuOpen(false);
    onSelectPage?.(pageId);
  }

  const effectiveHeaderHidden = headerHidden && !mobileMenuOpen;

  return (
    <>
      {mobileMenuOpen && <div className="portal-navbar-spacer" aria-hidden="true" />}
      <header className={`portal-navbar${headerScrolled ? ' landing-header-scrolled' : ''}${effectiveHeaderHidden ? ' header-hidden' : ''}${mobileMenuOpen ? ' menu-open' : ''}`}>
      <div className="portal-navbar-inner">
        <button
          type="button"
          className="portal-brand-btn"
          onClick={() => pickPage('home')}
          aria-label="OlympIQ Home"
        >
          <img src={olympIqLogo} alt="OlympIQ" />
          <span>OlympIQ</span>
        </button>

        <nav className="portal-nav-links" aria-label="Main navigation">
          {PORTAL_NAV_ITEMS.map(item => {
            const isNavActive = activePage === item.id || (
              item.id === 'practice-hub' && ['topic-practice', 'mock-test', 'previous-year'].includes(activePage)
            );
            return (
              <button
                key={item.id}
                type="button"
                className={`portal-nav-link ${isNavActive ? 'is-active' : ''}`}
                onClick={() => pickPage(item.id)}
                aria-current={isNavActive ? 'page' : undefined}
              >
                <NavIcon name={item.icon} size={15} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="portal-nav-right">
          {onOpenGuest && !student && (
            <button type="button" className="portal-ghost-pill hide-compact" onClick={() => { setMobileMenuOpen(false); onOpenGuest(); }}>
              <NavIcon name="mock" size={14} />
              <span>Guest</span>
            </button>
          )}
          {onOpenPlans && (
            <button
              type="button"
              className={`portal-plan-pill hide-compact ${subscription?.isPremium ? 'is-premium' : ''}`}
              onClick={() => { setMobileMenuOpen(false); onOpenPlans(); }}
            >
              <NavIcon name="plans" size={14} />
              <span>{subscription?.isPremium ? 'Premium' : 'Plans'}</span>
            </button>
          )}
          <button
            type="button"
            className="portal-theme-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
          </button>
          {student ? (
            <div className="portal-student-cluster">
              <button
                type="button"
                className="portal-avatar-btn"
                onClick={() => { setMobileMenuOpen(false); onOpenAccount?.(); }}
                aria-label="Open My Account"
                title="My Account"
              >
                {student.avatarUrl && !avatarFailed ? (
                  <span className="portal-avatar has-photo">
                    <img
                      src={student.avatarUrl}
                      alt={student.name || 'Student avatar'}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                    />
                  </span>
                ) : (
                  <span className="portal-avatar">{student.name?.[0]?.toUpperCase() || 'S'}</span>
                )}
              </button>
              <button type="button" className="portal-login-cta is-logout" onClick={onLogout}>Logout</button>
            </div>
          ) : (
            <button type="button" className="portal-login-cta" onClick={() => { setMobileMenuOpen(false); onLogin?.(); }}>
              LOG IN
            </button>
          )}
          <button
            type="button"
            className="portal-mobile-toggle"
            onClick={() => setMobileMenuOpen(v => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <NavIcon name={mobileMenuOpen ? 'close' : 'menu'} size={18} />
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="portal-mobile-drawer">
          <div className="portal-mobile-grid">
            {PORTAL_NAV_ITEMS.map(item => {
              const isNavActive = activePage === item.id || (
                item.id === 'practice-hub' && ['topic-practice', 'mock-test', 'previous-year'].includes(activePage)
              );
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`portal-nav-link ${isNavActive ? 'is-active' : ''}`}
                  onClick={() => pickPage(item.id)}
                >
                  <NavIcon name={item.icon} size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {student && onOpenAccount && (
              <button type="button" className="portal-nav-link" onClick={() => { setMobileMenuOpen(false); onOpenAccount(); }}>
                <NavIcon name="parent" size={16} />
                <span>My Account</span>
              </button>
            )}
            {onOpenGuest && !student && (
              <button type="button" className="portal-nav-link" onClick={() => { setMobileMenuOpen(false); onOpenGuest(); }}>
                <NavIcon name="mock" size={16} />
                <span>Guest Exam</span>
              </button>
            )}
            {onOpenPlans && (
              <button
                type="button"
                className={`portal-nav-link ${subscription?.isPremium ? 'is-active' : ''}`}
                onClick={() => { setMobileMenuOpen(false); onOpenPlans(); }}
              >
                <NavIcon name="plans" size={16} />
                <span>{subscription?.isPremium ? 'Premium Plan' : 'Plans'}</span>
              </button>
            )}
            {!isStandaloneApp && (
              <button
                type="button"
                className={`portal-nav-link portal-mobile-install-link${canInstallApp ? '' : ' mobile-only-install'}`}
                onClick={triggerInstallApp}
              >
                <NavIcon name="download" size={16} />
                <span>Install Mobile App</span>
              </button>
            )}
          </div>
        </div>
      )}
      </header>
      <InstallAppGuideModal />
    </>
  );
}

export function ScrollTopFab() {
  return (
    <button
      type="button"
      className="scroll-top-fab scroll-top-flower"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      title="Back to top"
    >
      <svg className="scroll-flower-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="scrollFlowerPetalGrad" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="55%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#eab308" />
          </radialGradient>
          <radialGradient id="scrollFlowerDarkPetalGrad" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#eab308" />
          </radialGradient>
          <radialGradient id="scrollFlowerCenterGrad" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#ffedd5" />
            <stop offset="55%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#c2410c" />
          </radialGradient>
          <linearGradient id="scrollFlowerLeafGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6ee79c" />
            <stop offset="100%" stopColor="#1f9d63" />
          </linearGradient>
        </defs>

        {/* Little green leaves under the blossom */}
        <path d="M30 48C21 48 13 53 12 60C20 61 28 57 31 51Z" fill="url(#scrollFlowerLeafGrad)" stroke="#146c43" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M34 48C43 48 51 53 52 60C44 61 36 57 33 51Z" fill="url(#scrollFlowerLeafGrad)" stroke="#146c43" strokeWidth="1.3" strokeLinejoin="round" />

        {/* Rotating 6-petal flower crown */}
        <g className="flower-petals">
          {[0, 60, 120, 180, 240, 300].map(angle => (
            <g key={angle} transform={`rotate(${angle} 32 30)`}>
              <ellipse
                cx="32"
                cy="14.5"
                rx="8.6"
                ry="12.5"
                className="flower-petal-shape"
              />
              <path d="M32 10.5V20" stroke="rgba(255,255,255,0.68)" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          ))}
        </g>

        {/* Warm amber-orange flower center with Up arrow */}
        <circle cx="32" cy="30" r="11.5" fill="url(#scrollFlowerCenterGrad)" stroke="#9a3412" strokeWidth="1.5" />
        <circle cx="32" cy="30" r="9.2" stroke="rgba(255,255,255,0.62)" strokeWidth="1" strokeDasharray="2 2.5" />
        <path
          className="flower-arrow"
          d="M32 35V25M27.8 29.2L32 25L36.2 29.2"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function HomeHeroBanner({
  eyebrow = 'OLYMPIQ STUDENT PORTAL · CLASSES 1–12',
  title = 'Build confidence through smarter practice',
  subtitle = 'Interactive animated lessons, SOF-aligned mock tests & live progress tracking.',
  primaryLabel = 'START PRACTISING',
  onPrimary,
  secondaryLabel = 'Try Instant Guest Exam →',
  onSecondary
}) {
  const [canInstallApp, promptInstallApp, isStandaloneApp] = usePwaInstall();

  return (
    <div className="home-hero-banner">
      <img src={homeBannerBg} alt="Students studying happily together at a sunlit desk" className="home-hero-banner-img" />
      <div className="home-hero-banner-scrim" aria-hidden="true" />
      <div className="home-hero-banner-content">
        <span className="home-banner-pill">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <div className="home-banner-actions">
          <button type="button" className="next-step-cta" onClick={onPrimary}>
            {primaryLabel}
          </button>
          {onSecondary && (
            <button type="button" className="home-banner-ghost" onClick={onSecondary}>
              {secondaryLabel}
            </button>
          )}
          {!isStandaloneApp && (
            <button
              type="button"
              className={`home-banner-install-btn home-banner-mobile-install${canInstallApp ? '' : ' mobile-only-install'}`}
              onClick={promptInstallApp}
              title="Install OlympIQ App on your device"
            >
              <span className="home-install-ico" aria-hidden="true">
                <NavIcon name="download" size={14} />
              </span>
              <span>Install Mobile App</span>
              <span className="home-install-tag">FREE</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PortalHomeHero({
  bannerEyebrow = 'YOUR NEXT STEP · OLYMPIQ',
  bannerSecondaryLabel = 'Try Instant Guest Exam →',
  onBannerSecondary,
  classes = [],
  classCounts = {},
  selectedClass,
  onClassChange,
  subjects = [],
  selectedSubject,
  onSubjectChange,
  loading = false,
  error = '',
  classesError = '',
  onRetryClasses,
  onContinue,
  onStartPractising,
  onChooseMode,
  onGuest,
  rightActionLabel = 'Try instant Guest Exam →',
  onRightAction,
  onOpenSofGuide,
  heroImageSrc,
  classPillsNode,
  loaderNode,
  quickExtraNode = null,
  footerNode = null
}) {
  const selectedSubjectInfo = subjects.find(item => (item.testId || item.subject) === selectedSubject || item.subject === selectedSubject);
  const clsNum = Number(selectedClass) || 5;
  const isLower = clsNum <= 4;
  const glancePattern = SOF_OLYMPIAD_GUIDE[0][isLower ? 'patternLower' : 'patternUpper'];
  const glanceTotalQ = glancePattern.reduce((sum, item) => sum + item.q, 0);
  const glanceTotalM = glancePattern.reduce((sum, item) => sum + item.q * item.m, 0);
  const howSteps = [
    { id: 'pick', tone: 'blue', title: 'Pick your class', desc: 'Choose from Classes 1–12 & live Olympiad subjects tailored to your syllabus.' },
    { id: 'practise', tone: 'teal', title: 'Practise by chapter', desc: 'Learn with interactive audio lessons and chapter drills with instant explanations.' },
    { id: 'mock', tone: 'orange', title: 'Take a mock test', desc: 'Attempt timed SOF-style papers with live palette highlights & zero clutter.' },
    { id: 'track', tone: 'purple', title: 'Track progress', desc: 'See strong & weak chapters, accuracy, exam history & downloadable Result PDFs.' }
  ];

  return (
    <section className="portal-hero-canvas">
      <HomeHeroBanner
        eyebrow={bannerEyebrow}
        title="Build confidence through smarter practice"
        subtitle="Choose a class and subject. Watch interactive animated lessons, attempt SOF mock tests, and track mastery."
        primaryLabel="START PRACTISING"
        onPrimary={onStartPractising}
        secondaryLabel={bannerSecondaryLabel}
        onSecondary={onBannerSecondary || onGuest}
      />

      <div className="portal-hero-grid" style={{ marginTop: 22 }}>
        <div className="portal-hero-left">

          <div className="prep-selector-block">
            <h2>Select your preparation</h2>
            <div className="prep-selector-row">
              <label className="prep-field">
                <span>Class</span>
                <span className="select-control">
                  <select value={selectedClass} onChange={e => onClassChange(e.target.value)} disabled={loading || classes.length === 0}>
                    <option value="">Select class</option>
                    {classes.map(classNumber => (
                      <option key={classNumber} value={classNumber}>
                        Class {classNumber}{classCounts[classNumber] ? ` (${classCounts[classNumber]} tests)` : ''}
                      </option>
                    ))}
                  </select>
                  <span className="select-control-arrow" aria-hidden="true" />
                </span>
              </label>

              <label className="prep-field">
                <span>Subject</span>
                <span className="select-control">
                  <select value={selectedSubject} onChange={e => onSubjectChange(e.target.value)} disabled={loading || !selectedClass || subjects.length === 0}>
                    <option value="">{loading ? 'Loading mock tests…' : 'Select mock test / subject'}</option>
                    {subjects.map(item => (
                      <option key={item.testId || item.subject} value={item.testId || item.subject}>
                        {item.testName || item.subject} ({item.count} Qs){item.accessType === 'premium' ? ' ★' : ''}
                      </option>
                    ))}
                  </select>
                  <span className="select-control-arrow" aria-hidden="true" />
                </span>
              </label>

              <button
                type="button"
                className="prep-continue-btn"
                disabled={!selectedClass || (!selectedSubject && subjects.length > 0)}
                onClick={onContinue}
              >
                CONTINUE
              </button>
            </div>

            {classPillsNode}
            {loaderNode}
            {error && <div className="error">{error}</div>}
            {classesError && (
              <div className="error" role="alert">
                {classesError}
                <button className="secondary retry-button" type="button" onClick={onRetryClasses}>Retry</button>
              </div>
            )}
            {!loading && !classesError && classes.length === 0 && (
              <p className="landing-help">No active mock tests found yet. Add questions and publish mock tests in the Admin Console.</p>
            )}
            {selectedClass && subjects.length === 0 && !loading && !classesError && (
              <p className="landing-help">No subjects are available for Class {selectedClass} yet.</p>
            )}
          </div>

          <div className="prepare-mode-panel">
            <div className="prepare-mode-heading">
              <span className="prepare-heading-accent" aria-hidden="true" />
              <h3>Choose how to prepare</h3>
              {selectedSubjectInfo && (
                <small className="prepare-selection-chip">
                  {selectedSubjectInfo.olympiad || 'Mock'} · {selectedSubjectInfo.count} Qs
                </small>
              )}
            </div>

            <div className="prepare-mode-cards">
              <button type="button" className="prepare-mode-card mode-topic" onClick={() => onChooseMode?.('topic')}>
                <span className="mode-icon-circle"><NavIcon name="topic" size={20} /></span>
                <strong>Topic Practice</strong>
                <span>By chapter</span>
              </button>

              <button type="button" className="prepare-mode-card mode-mock" onClick={() => onChooseMode?.('mock')}>
                <span className="mode-icon-circle"><NavIcon name="mock" size={20} /></span>
                <strong>Mock Test</strong>
                <span>Exam style</span>
              </button>

              <button type="button" className="prepare-mode-card mode-pyq" onClick={() => onChooseMode?.('pyq')}>
                <span className="mode-icon-circle"><NavIcon name="pyq" size={20} /></span>
                <strong>Previous Year Questions</strong>
                <span>Past papers</span>
              </button>
            </div>
          </div>

          {quickExtraNode}
        </div>
      </div>

      {/* Band 2: How OlympIQ Works */}
      <div className="home-works-band">
        <div className="home-works-head">
          <div>
            <span className="home-works-eyebrow">SIMPLE WEEKLY FLOW</span>
            <h2>How OlympIQ works</h2>
          </div>
          <p>Practise. Understand. Improve. — four simple steps every week.</p>
        </div>
        <div className="home-works-steps">
          {howSteps.map(step => (
            <div key={step.id} className={`home-step-card tone-${step.tone}`}>
              <div className="home-step-icon-stage">
                <WeeklyStepFunnyIcon kind={step.id} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Daily Brain Teaser */}
      <DailyBrainTeaserCard classNumber={clsNum} />

      {/* Band 3: Class X Exam at a Glance */}
      <div className="home-glance-section">
        <div className="home-glance-head">
          <div>
            <h2>Class {clsNum} Exam at a glance</h2>
            <p className="muted">
              Level 1 SOF pattern benchmark: {glanceTotalQ} MCQs, {glanceTotalM} marks, 60 minutes, no negative marking
              {subjects.length > 0 ? ` · ${subjects.length} live test${subjects.length === 1 ? '' : 's'} active` : ''}.
            </p>
          </div>
          {onOpenSofGuide && (
            <button type="button" className="portal-outline-btn" onClick={onOpenSofGuide}>
              Read the SOF Guide →
            </button>
          )}
        </div>

        <div className="home-glance-grid">
          {glancePattern.map((sec, idx) => {
            const secMarks = sec.q * sec.m;
            const sharePct = glanceTotalM ? Math.round((secMarks * 100) / glanceTotalM) : 0;
            return (
              <article key={sec.section} className={`home-glance-card tone-${idx % 4}`}>
                <div className="home-glance-stat">
                  <strong>{sec.q}</strong>
                  <span>questions · {sec.m} mark{sec.m > 1 ? 's' : ''} each</span>
                </div>
                <h3>{sec.section}</h3>
                <div className="tp-meter-track">
                  <span style={{ width: `${sharePct}%` }} />
                </div>
                <small>{sharePct}% of total marks ({secMarks} marks)</small>
              </article>
            );
          })}
        </div>
      </div>
      {footerNode}
    </section>
  );
}

const DAILY_BRAIN_TEASERS = {
  junior: [
    {
      tag: 'Number Pattern',
      q: 'What comes next in this pattern: 4, 8, 12, 16, ___?',
      options: ['18', '20', '22', '24'],
      answer: 1,
      explain: 'Each step adds 4! 16 + 4 = 20.'
    },
    {
      tag: 'Clock Riddle',
      q: 'If a clock shows 3:30 right now, what time will it be 45 minutes later?',
      options: ['4:05', '4:15', '4:25', '3:75'],
      answer: 1,
      explain: '30 minutes takes us to 4:00, plus 15 more minutes makes 4:15!'
    },
    {
      tag: 'Farm Math',
      q: 'Riya counts 3 hens and 2 cows in a farmyard. How many legs do they have altogether?',
      options: ['10', '12', '14', '16'],
      answer: 2,
      explain: '3 hens × 2 legs = 6, plus 2 cows × 4 legs = 8. Together: 6 + 8 = 14 legs!'
    },
    {
      tag: 'Science Spark',
      q: 'Which part of a green plant acts like its kitchen to make food using sunlight?',
      options: ['Root', 'Stem', 'Leaf', 'Seed'],
      answer: 2,
      explain: 'Green leaves contain chlorophyll and make food through photosynthesis!'
    }
  ],
  middle: [
    {
      tag: 'Logic Series',
      q: 'Find the missing number in the sequence: 3, 6, 12, 24, ___?',
      options: ['36', '42', '48', '54'],
      answer: 2,
      explain: 'Every number doubles the previous one: 24 × 2 = 48!'
    },
    {
      tag: 'Geometry Dash',
      q: 'A square garden has a perimeter of 36 cm. What is its area?',
      options: ['36 sq cm', '72 sq cm', '81 sq cm', '144 sq cm'],
      answer: 2,
      explain: 'Side = 36 ÷ 4 = 9 cm. So Area = 9 × 9 = 81 sq cm!'
    },
    {
      tag: 'Speed Puzzle',
      q: 'A train travels 180 km in 3 hours at a constant speed. How far does it go in 5 hours?',
      options: ['240 km', '280 km', '300 km', '360 km'],
      answer: 2,
      explain: 'Speed = 180 ÷ 3 = 60 km/h. In 5 hours: 60 × 5 = 300 km!'
    },
    {
      tag: 'Science Mystery',
      q: 'Which gas makes up about 78% of Earth’s atmosphere?',
      options: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Hydrogen'],
      answer: 2,
      explain: 'Air is roughly 78% Nitrogen and 21% Oxygen!'
    }
  ],
  senior: [
    {
      tag: 'Algebra Quickie',
      q: 'If 3x + 7 = 25, what is the value of 2x − 1?',
      options: ['9', '11', '12', '13'],
      answer: 1,
      explain: '3x = 18 gives x = 6, so 2(6) − 1 = 11!'
    },
    {
      tag: 'Probability Toss',
      q: 'When two fair coins are tossed together, what is the probability of getting at least one Head?',
      options: ['1/4', '1/2', '3/4', '2/3'],
      answer: 2,
      explain: 'Outcomes: HH, HT, TH, TT. 3 out of 4 outcomes have at least one Head!'
    },
    {
      tag: 'Coding Logic',
      q: 'If APPLE is coded as BQQMF (+1 letter shift), how is MATH coded?',
      options: ['NBUI', 'MZSG', 'NCVJ', 'NBUJ'],
      answer: 0,
      explain: 'Shift each letter +1 forward: M→N, A→B, T→U, H→I = NBUI!'
    },
    {
      tag: 'Physics Pulse',
      q: 'If the distance between two masses doubles, the gravitational force between them becomes:',
      options: ['Double', 'Half', 'One-fourth', 'Four times'],
      answer: 2,
      explain: 'Gravity follows an inverse-square law (1/r²): doubling distance makes force 1/4!'
    }
  ]
};

function playTeaserChime(isCorrect) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = isCorrect ? [523.25, 659.25, 783.99] : [260, 210];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isCorrect ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.08;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
    setTimeout(() => { ctx.close?.().catch?.(() => {}); }, 600);
  } catch {}
}

function DailyBrainTeaserCard({ classNumber = 5 }) {
  const band = Number(classNumber) <= 4 ? 'junior' : Number(classNumber) <= 8 ? 'middle' : 'senior';
  const pool = DAILY_BRAIN_TEASERS[band];
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [streak, setStreak] = useState(0);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setIdx(0);
    setPicked(null);
  }, [band]);

  const item = pool[idx % pool.length];
  const isCorrect = picked === item.answer;

  function chooseOption(optIdx) {
    if (picked !== null) return;
    setPicked(optIdx);
    const right = optIdx === item.answer;
    if (right) setStreak(s => s + 1);
    else setStreak(0);
    if (soundOn) playTeaserChime(right);
  }

  function nextPuzzle() {
    setPicked(null);
    setIdx(prev => (prev + 1) % pool.length);
  }

  return (
    <div className="brain-teaser-card" aria-label="1-Minute Brain Teaser">
      <div className="brain-teaser-head">
        <div className="brain-teaser-lead">
          <span className="perf-head-icon tone-orange"><NavIcon name="bolt" size={18} /></span>
          <div>
            <span className="brain-teaser-eyebrow">1-MINUTE WARMUP · CLASS {classNumber}</span>
            <h3>Brain Teaser Challenge</h3>
          </div>
        </div>
        <div className="brain-teaser-meta">
          <span className="brain-teaser-tag">{item.tag}</span>
          {streak > 0 && (
            <span className="brain-streak-pill">
              <NavIcon name="sparkles" size={12} />
              <span>{streak} Streak!</span>
            </span>
          )}
          <button
            type="button"
            className="brain-sound-btn"
            onClick={() => setSoundOn(on => !on)}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundOn ? 'Sound On' : 'Muted'}
          >
            {soundOn ? '🔊 Sound' : '🔇 Muted'}
          </button>
        </div>
      </div>

      <p className="brain-teaser-q">{item.q}</p>

      <div className="brain-teaser-options">
        {item.options.map((opt, optIdx) => {
          const selected = picked === optIdx;
          const rightChoice = picked !== null && optIdx === item.answer;
          const wrongChoice = picked !== null && selected && optIdx !== item.answer;
          return (
            <button
              key={opt}
              type="button"
              disabled={picked !== null}
              className={`brain-opt-btn${rightChoice ? ' is-right' : ''}${wrongChoice ? ' is-wrong' : ''}`}
              onClick={() => chooseOption(optIdx)}
            >
              <span className="brain-opt-letter">{String.fromCharCode(65 + optIdx)}</span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className={`brain-teaser-feedback ${isCorrect ? 'is-right' : 'is-wrong'}`}>
          <div>
            <strong>{isCorrect ? 'Awesome! You nailed it!' : 'Nice try! Let’s see why:'}</strong>
            <p>{item.explain}</p>
          </div>
          <button type="button" className="prep-continue-btn" onClick={nextPuzzle}>
            <span>Next Puzzle →</span>
          </button>
        </div>
      )}
    </div>
  );
}

function WeeklyStepFunnyIcon({ kind }) {
  if (kind === 'pick') {
    // Goofy smiling school backpack buddy wearing oversized glasses + waving pencil
    return (
      <svg className="home-step-funny-svg" viewBox="0 0 112 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="56" cy="40" r="32" fill="#DBEAFE" />
        {/* Waving yellow pencil buddy on right */}
        <g transform="rotate(16 88 36)">
          <rect x="82" y="18" width="10" height="30" rx="3" fill="#FBBF24" stroke="#143752" strokeWidth="2.2" />
          <path d="M82 48l5 9 5-9H82Z" fill="#FDE68A" stroke="#143752" strokeWidth="2" strokeLinejoin="round" />
          <rect x="82" y="14" width="10" height="6" rx="2" fill="#FB7185" stroke="#143752" strokeWidth="2" />
        </g>
        {/* Backpack handle & body */}
        <path d="M44 16c0-5 24-5 24 0" stroke="#143752" strokeWidth="3" strokeLinecap="round" />
        <rect x="31" y="17" width="46" height="50" rx="16" fill="#38BDF8" stroke="#143752" strokeWidth="2.6" />
        <rect x="37" y="44" width="34" height="17" rx="8" fill="#BAE6FD" stroke="#143752" strokeWidth="2.2" />
        {/* Oversized funny glasses & huge smile */}
        <circle cx="45" cy="31" r="6.5" fill="#FFFFFF" stroke="#143752" strokeWidth="2.2" />
        <circle cx="63" cy="31" r="6.5" fill="#FFFFFF" stroke="#143752" strokeWidth="2.2" />
        <path d="M51.5 31h5" stroke="#143752" strokeWidth="2.2" />
        <circle cx="46" cy="31" r="2.2" fill="#143752" />
        <circle cx="62" cy="31" r="2.2" fill="#143752" />
        <circle cx="38" cy="37" r="2.4" fill="#FB7185" fillOpacity="0.65" />
        <circle cx="70" cy="37" r="2.4" fill="#FB7185" fillOpacity="0.65" />
        <path d="M47 49c3.5 4.5 10.5 4.5 14 0" stroke="#143752" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M22 24l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#FBBF24" />
      </svg>
    );
  }

  if (kind === 'practise') {
    // Dancing headphone lightbulb singing along with floating music notes
    return (
      <svg className="home-step-funny-svg" viewBox="0 0 112 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="56" cy="40" r="32" fill="#CCFBF1" />
        {/* Music notes */}
        <path d="M23 28v-9l8-2v9" stroke="#0F766E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="21" cy="29" r="2.8" fill="#14B8A6" />
        <circle cx="29" cy="27" r="2.8" fill="#14B8A6" />
        <path d="M88 22l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#FBBF24" />
        {/* Headphones band + earcups */}
        <path d="M35 36c0-13 9-22 21-22s21 9 21 22" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="29" y="32" width="8" height="16" rx="4" fill="#14B8A6" stroke="#143752" strokeWidth="2.2" />
        <rect x="75" y="32" width="8" height="16" rx="4" fill="#14B8A6" stroke="#143752" strokeWidth="2.2" />
        {/* Glowing bulb character */}
        <path d="M56 19c-10.5 0-18 7.5-18 17.5 0 6 3 10.5 7 13.5 1.5 1.5 2 3.5 2 5.5h18c0-2 .5-4 2-5.5 4-3 7-7.5 7-13.5C74 26.5 66.5 19 56 19Z" fill="#FDE047" stroke="#143752" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Happy curved singing eyes & tongue smile */}
        <path d="M46 35c1.5-2.5 4.5-2.5 6 0" stroke="#143752" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M60 35c1.5-2.5 4.5-2.5 6 0" stroke="#143752" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M49 42c2.5 5 11.5 5 14 0Z" fill="#FB7185" stroke="#143752" strokeWidth="2" strokeLinejoin="round" />
        <rect x="49" y="55" width="14" height="6" rx="3" fill="#94A3B8" stroke="#143752" strokeWidth="2" />
        <rect x="51" y="61" width="10" height="4.5" rx="2.2" fill="#64748B" stroke="#143752" strokeWidth="1.8" />
      </svg>
    );
  }

  if (kind === 'mock') {
    // Hilarious winged rocket stopwatch buddy zooming with a goofy wink
    return (
      <svg className="home-step-funny-svg" viewBox="0 0 112 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="56" cy="40" r="32" fill="#FFEDD5" />
        {/* Cute wings */}
        <path d="M32 39l-14-6c-2 6 2 12 8 14l6-8Z" fill="#FB923C" stroke="#143752" strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M80 39l14-6c2 6-2 12-8 14l-6-8Z" fill="#FB923C" stroke="#143752" strokeWidth="2.1" strokeLinejoin="round" />
        {/* Rocket flame puff */}
        <path d="M47 64l4.5 8 4.5-5 4.5 5 4.5-8" fill="#FDE047" stroke="#EA580C" strokeWidth="2" strokeLinejoin="round" />
        {/* Stopwatch top */}
        <rect x="50" y="9" width="12" height="6.5" rx="2.8" fill="#F97316" stroke="#143752" strokeWidth="2.1" />
        <path d="M56 15.5V19" stroke="#143752" strokeWidth="2.4" />
        {/* Clock face */}
        <circle cx="56" cy="41" r="22" fill="#FFFFFF" stroke="#143752" strokeWidth="2.6" />
        <circle cx="56" cy="41" r="16.5" fill="#FFF7ED" stroke="#FDBA74" strokeWidth="1.8" />
        {/* Wink & grin */}
        <circle cx="49" cy="37" r="2.6" fill="#143752" />
        <path d="M59 37c1.5-2.5 5-2.5 6.5 0" stroke="#143752" strokeWidth="2.3" strokeLinecap="round" />
        <circle cx="44" cy="42" r="2.2" fill="#FB7185" fillOpacity="0.6" />
        <circle cx="68" cy="42" r="2.2" fill="#FB7185" fillOpacity="0.6" />
        <path d="M49 45.5c2.5 4.5 11.5 4.5 14 0Z" fill="#FB7185" stroke="#143752" strokeWidth="2" strokeLinejoin="round" />
        <path d="M90 16l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#FBBF24" />
      </svg>
    );
  }

  // Cheerful star-crowned trophy buddy cheering on colorful rising bars
  return (
    <svg className="home-step-funny-svg" viewBox="0 0 112 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="56" cy="40" r="32" fill="#EDE9FE" />
      {/* Mini rising progress bars on right */}
      <rect x="69" y="47" width="8" height="17" rx="3" fill="#38BDF8" stroke="#143752" strokeWidth="1.9" />
      <rect x="80" y="37" width="8" height="27" rx="3" fill="#34D399" stroke="#143752" strokeWidth="1.9" />
      <rect x="91" y="25" width="8" height="39" rx="3" fill="#FBBF24" stroke="#143752" strokeWidth="1.9" />
      {/* Golden Trophy Buddy */}
      <path d="M24 25h-6c0 9 4 14 9 14" stroke="#143752" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M58 25h6c0 9-4 14-9 14" stroke="#143752" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M24 19h34v16c0 10-7.5 17-17 17S24 45 24 35V19Z" fill="#FBBF24" stroke="#143752" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="37" y="52" width="8" height="7" fill="#F59E0B" stroke="#143752" strokeWidth="2" />
      <rect x="30" y="59" width="22" height="6" rx="3" fill="#8B5CF6" stroke="#143752" strokeWidth="2.2" />
      {/* Googly proud face */}
      <circle cx="35" cy="30" r="3.6" fill="#FFFFFF" stroke="#143752" strokeWidth="1.8" />
      <circle cx="47" cy="30" r="3.6" fill="#FFFFFF" stroke="#143752" strokeWidth="1.8" />
      <circle cx="35.6" cy="30" r="1.5" fill="#143752" />
      <circle cx="47.6" cy="30" r="1.5" fill="#143752" />
      <path d="M35 38c3 4 9 4 12 0" stroke="#143752" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M95 11l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#F59E0B" />
    </svg>
  );
}

function AboutPillarIllustration({ kind }) {
  if (kind === 'topic') {
    // Funny bespectacled lightbulb buddy reading an open book
    return (
      <svg className="about-mascot-svg" viewBox="0 0 140 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="70" cy="52" r="42" fill="#DBEAFE" fillOpacity="0.7" />
        {/* Sparkles */}
        <path d="M24 30l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6Z" fill="#FBBF24" />
        <circle cx="114" cy="28" r="4" fill="#60A5FA" />
        <circle cx="118" cy="48" r="2.5" fill="#F59E0B" />
        {/* Open book base */}
        <path d="M30 84c14-6 28-6 40 2 12-8 26-8 40-2v12c-14-5-28-5-40 2-12-7-26-7-40-2V84Z" fill="#FFFFFF" stroke="#1E40AF" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M70 86v12" stroke="#1E40AF" strokeWidth="2.2" />
        {/* Bulb head */}
        <path d="M70 16c-14 0-24 10-24 23 0 8 4 14 9 18 2 2 3 5 3 8h24c0-3 1-6 3-8 5-4 9-10 9-18 0-13-10-23-24-23Z" fill="#FDE047" stroke="#143752" strokeWidth="2.6" strokeLinejoin="round" />
        {/* Cute glasses & big goofy smile */}
        <circle cx="60" cy="39" r="6.5" fill="#FFFFFF" stroke="#143752" strokeWidth="2.2" />
        <circle cx="80" cy="39" r="6.5" fill="#FFFFFF" stroke="#143752" strokeWidth="2.2" />
        <path d="M66.5 39h7" stroke="#143752" strokeWidth="2.2" />
        <circle cx="61" cy="39" r="2.2" fill="#143752" />
        <circle cx="79" cy="39" r="2.2" fill="#143752" />
        <circle cx="52" cy="45" r="2.6" fill="#FB7185" fillOpacity="0.55" />
        <circle cx="88" cy="45" r="2.6" fill="#FB7185" fillOpacity="0.55" />
        <path d="M63 49c3 4 11 4 14 0" stroke="#143752" strokeWidth="2.4" strokeLinecap="round" />
        {/* Bulb base */}
        <rect x="60" y="65" width="20" height="7" rx="3.5" fill="#94A3B8" stroke="#143752" strokeWidth="2.2" />
        <rect x="63" y="72" width="14" height="5" rx="2.5" fill="#64748B" stroke="#143752" strokeWidth="2" />
      </svg>
    );
  }

  if (kind === 'mock') {
    // Cheerful winking rocket-stopwatch buddy zooming with little wings
    return (
      <svg className="about-mascot-svg" viewBox="0 0 140 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="70" cy="54" r="42" fill="#FFEDD5" fillOpacity="0.75" />
        {/* Zoom lines & wings */}
        <path d="M36 52l-16-8c-2 7 2 15 10 18l6-10Z" fill="#FB923C" stroke="#143752" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M104 52l16-8c2 7-2 15-10 18l-6-10Z" fill="#FB923C" stroke="#143752" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M58 92l6 10 6-7 6 7 6-10" fill="#FDE047" stroke="#EA580C" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Stopwatch top button */}
        <rect x="63" y="12" width="14" height="8" rx="3" fill="#F97316" stroke="#143752" strokeWidth="2.2" />
        <path d="M70 20v5" stroke="#143752" strokeWidth="2.6" />
        <path d="M96 26l6-5" stroke="#143752" strokeWidth="3" strokeLinecap="round" />
        {/* Body */}
        <circle cx="70" cy="57" r="30" fill="#FFFFFF" stroke="#143752" strokeWidth="2.8" />
        <circle cx="70" cy="57" r="23" fill="#FFF7ED" stroke="#FDBA74" strokeWidth="2" />
        {/* Fun winking eyes & playful grin */}
        <circle cx="60" cy="51" r="3.2" fill="#143752" />
        <path d="M75 51c2-3 6-3 8 0" stroke="#143752" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="53" cy="58" r="2.8" fill="#FB7185" fillOpacity="0.6" />
        <circle cx="87" cy="58" r="2.8" fill="#FB7185" fillOpacity="0.6" />
        <path d="M61 62c3 6 15 6 18 0Z" fill="#FB7185" stroke="#143752" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M112 24l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5 2.5-5Z" fill="#FBBF24" />
      </svg>
    );
  }

  if (kind === 'performance') {
    // Funny nerd owl mascot pointing at rising colourful bars
    return (
      <svg className="about-mascot-svg" viewBox="0 0 140 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="70" cy="54" r="42" fill="#EDE9FE" fillOpacity="0.78" />
        {/* Rising Mini Bars */}
        <rect x="88" y="66" width="10" height="24" rx="4" fill="#38BDF8" stroke="#143752" strokeWidth="2" />
        <rect x="102" y="52" width="10" height="38" rx="4" fill="#34D399" stroke="#143752" strokeWidth="2" />
        <rect x="116" y="36" width="10" height="54" rx="4" fill="#FBBF24" stroke="#143752" strokeWidth="2" />
        <path d="M121 18l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2 2-4.5Z" fill="#F59E0B" />
        {/* Cute Owl Body */}
        <path d="M26 32l8 8c5-3 12-3 17 0l8-8c2 10 3 22 3 34 0 15-8 26-19.5 26S23 81 23 66c0-12 1-24 3-34Z" fill="#8B5CF6" stroke="#143752" strokeWidth="2.6" strokeLinejoin="round" />
        <ellipse cx="42.5" cy="70" rx="11" ry="13" fill="#DDD6FE" />
        {/* Big googly owl eyes */}
        <circle cx="34" cy="48" r="8.5" fill="#FFFFFF" stroke="#143752" strokeWidth="2.2" />
        <circle cx="51" cy="48" r="8.5" fill="#FFFFFF" stroke="#143752" strokeWidth="2.2" />
        <circle cx="35.5" cy="48" r="3.4" fill="#143752" />
        <circle cx="52.5" cy="48" r="3.4" fill="#143752" />
        <circle cx="36.5" cy="46.5" r="1.2" fill="#FFFFFF" />
        <circle cx="53.5" cy="46.5" r="1.2" fill="#FFFFFF" />
        {/* Cute beak */}
        <path d="M39 54l3.5 5 3.5-5Z" fill="#FBBF24" stroke="#143752" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Little wing waving happily */}
        <path d="M60 60c8-4 15-2 17 3-3 6-10 8-16 6" fill="#A78BFA" stroke="#143752" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Cheerful Hero Shield Buddy wearing a golden crown
  return (
    <svg className="about-mascot-svg" viewBox="0 0 140 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="70" cy="56" r="42" fill="#CCFBF1" fillOpacity="0.72" />
      {/* Tiny Royal Crown on top */}
      <path d="M51 28l5-13 14 8 14-8 5 13H51Z" fill="#FBBF24" stroke="#143752" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="56" cy="14" r="2.5" fill="#FDE047" />
      <circle cx="70" cy="18" r="2.5" fill="#FB7185" />
      <circle cx="84" cy="14" r="2.5" fill="#FDE047" />
      {/* Shield Body */}
      <path d="M70 96s28-10 28-34V34l-28-8-28 8v28c0 24 28 34 28 34Z" fill="#14B8A6" stroke="#143752" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M70 87s20-8 20-26V40l-20-5.5L50 40v21c0 18 20 26 20 26Z" fill="#5EEAD4" fillOpacity="0.35" />
      {/* Smiling hero face */}
      <circle cx="59" cy="55" r="3.4" fill="#143752" />
      <circle cx="81" cy="55" r="3.4" fill="#143752" />
      <circle cx="59.8" cy="53.6" r="1.1" fill="#FFFFFF" />
      <circle cx="81.8" cy="53.6" r="1.1" fill="#FFFFFF" />
      <circle cx="52" cy="61" r="3" fill="#FDA4AF" fillOpacity="0.75" />
      <circle cx="88" cy="61" r="3" fill="#FDA4AF" fillOpacity="0.75" />
      <path d="M62 64c4 5 12 5 16 0" stroke="#143752" strokeWidth="2.6" strokeLinecap="round" />
      {/* Sparkle stars */}
      <path d="M27 42l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5 2.5-5Z" fill="#FBBF24" />
      <path d="M113 44l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#2DD4BF" />
    </svg>
  );
}

export function AboutPage({ classes = [], onOpenPractice, onOpenPlans, onOpenSof, footerNode = null }) {
  const pillars = [
    {
      icon: 'topic',
      tone: 'blue',
      title: 'Concept-First Learning',
      desc: 'Age-appropriate SOF-style MCQs across Classes 1 to 12 with clear step-by-step explanations after submission.'
    },
    {
      icon: 'mock',
      tone: 'orange',
      title: 'Realistic Exam Engine',
      desc: 'Timed mock tests, live Question Palette with unattempted orange indicators, and automatic submission safety.'
    },
    {
      icon: 'performance',
      tone: 'purple',
      title: 'Actionable Analytics',
      desc: 'Track overall percentage, accuracy, speed per question, subject strength, and persistent Exam History.'
    },
    {
      icon: 'shield',
      tone: 'teal',
      title: 'Trusted Student Accounts',
      desc: 'Server-verified scoring, protected answer keys before submission, and instant downloadable Result PDFs.'
    }
  ];

  return (
    <section className="portal-subpage about-subpage">
      <div className="portal-page-hero about-hero-split">
        <div className="about-hero-copy">
          <div className="portal-page-badge"><NavIcon name="about" size={16} /><span>ABOUT OLYMPIQ</span></div>
          <h1>Smart, stress-free Olympiad preparation for Classes 1–12</h1>
          <p>OlympIQ transforms Olympiad prep into focused daily habits—combining topic practice, realistic mock tests, instant mistake loops, and visual progress cards.</p>
          <div className="portal-page-actions">
            <button type="button" className="next-step-cta" onClick={onOpenPractice}>Explore Practice Hub</button>
            <button type="button" className="prep-continue-btn" onClick={onOpenSof}>View SOF Guide</button>
            <button type="button" className="portal-outline-btn" onClick={onOpenPlans}>View Plans</button>
          </div>
        </div>
        <div className="about-logo-wrap">
          <div className="about-logo-showcase">
            <img src={olympIqLogo} alt="OlympIQ Emblem" className="about-hero-logo" />
          </div>
        </div>
      </div>

      <div className="portal-feature-grid about-pillars-grid">
        {pillars.map((p, idx) => (
          <article key={p.title} className={`portal-feature-card about-pillar-card tone-${p.tone}`}>
            <div className="about-mascot-stage">
              <AboutPillarIllustration kind={p.icon} />
              <span className="about-pillar-tag">#{idx + 1}</span>
            </div>
            <h3>{p.title}</h3>
            <p>{p.desc}</p>
          </article>
        ))}
      </div>

      <div className="portal-info-strip">
        <div>
          <strong>Active Class Coverage</strong>
          <p>{classes.length > 0 ? `${classes.length} active classes configured right now (Classes ${classes[0]}–${classes[classes.length - 1]}).` : 'Structured catalog ready across Classes 1 to 12.'}</p>
        </div>
        <div>
          <strong>Olympiad Categories</strong>
          <p>IMO, NSO, IEO, IGKO, ISSO, and ICO mock patterns with Free &amp; Premium test tiers.</p>
        </div>
      </div>
      {footerNode}
    </section>
  );
}

function SofGuideArtwork() {
  return (
    <svg className="sof-guide-artwork" viewBox="0 0 260 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="12" y="14" width="236" height="172" rx="22" fill="url(#sofBgGrad)" />
      <circle cx="52" cy="52" r="24" fill="#FDE68A" fillOpacity="0.65" />
      <circle cx="212" cy="148" r="28" fill="#A7F3D0" fillOpacity="0.55" />
      <rect x="52" y="48" width="156" height="108" rx="14" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
      <rect x="66" y="64" width="64" height="10" rx="5" fill="#143752" fillOpacity="0.85" />
      <rect x="66" y="82" width="128" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="66" y="96" width="110" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="66" y="114" width="54" height="26" rx="8" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.5" />
      <rect x="128" y="114" width="64" height="26" rx="8" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.5" />
      <path d="M188 30L192.5 40.5L204 42L195.5 49.5L197.5 61L188 55.5L178.5 61L180.5 49.5L172 42L183.5 40.5L188 30Z" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="188" cy="48" r="6" fill="#FEF3C7" />
      <path d="M77 127L83 132L95 120" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M144 127H176" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" />
      <defs>
        <linearGradient id="sofBgGrad" x1="12" y1="14" x2="248" y2="186" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E0F2FE" />
          <stop offset="0.55" stopColor="#FEF9C3" />
          <stop offset="1" stopColor="#DCFCE7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function PatternTableCard({ title, badge, rows }) {
  const totalQ = rows.reduce((sum, r) => sum + r.q, 0);
  const totalM = rows.reduce((sum, r) => sum + r.q * r.m, 0);
  return (
    <div className="sof-pattern-card">
      <div className="sof-pattern-head">
        <div>
          <span className="eyebrow">LEVEL 1 PAPER STRUCTURE</span>
          <h3>{title}</h3>
        </div>
        <span className="sof-live-pill">{badge || `${totalQ} Qs · ${totalM} Marks`}</span>
      </div>
      <div className="sof-table-wrap">
        <table className="sof-pattern-table">
          <thead>
            <tr>
              <th>Section</th>
              <th>Qs</th>
              <th>Marks / Q</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.section}>
                <td>{r.section}</td>
                <td>{r.q}</td>
                <td>{r.m}</td>
                <td><strong>{r.q * r.m}</strong></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td><strong>Total (60 Minutes · 0 Negative Marking)</strong></td>
              <td><strong>{totalQ}</strong></td>
              <td>—</td>
              <td><strong>{totalM}</strong></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export function SofGuidePage({
  applicableOlympiads = [],
  selectedClass,
  subjects = [],
  onOpenPracticeOlympiad,
  footerNode = null
}) {
  const [activeCode, setActiveCode] = useState(() => {
    try {
      const saved = sessionStorage.getItem('examly_sof_code');
      return SOF_OLYMPIAD_GUIDE.some(item => item.code === saved) ? saved : SOF_OLYMPIAD_GUIDE[0].code;
    } catch {
      return SOF_OLYMPIAD_GUIDE[0].code;
    }
  });
  useEffect(() => {
    try { sessionStorage.setItem('examly_sof_code', activeCode); }
    catch {}
  }, [activeCode]);
  const selectedGuide = SOF_OLYMPIAD_GUIDE.find(item => item.code === activeCode) || SOF_OLYMPIAD_GUIDE[0];
  const liveCount = subjects.filter(s => String(s.olympiad || '').toUpperCase() === selectedGuide.code).length;
  const isAvailableForClass = applicableOlympiads.some(o => o.code === selectedGuide.code);

  const syllabusEntries = Object.entries(selectedGuide.syllabusByClass || {});
  const liveClassChapters = Array.from(new Set(
    subjects
      .filter(s => (!selectedGuide.code || String(s.olympiad || '').toUpperCase() === selectedGuide.code) && s.chapter)
      .map(s => String(s.chapter).trim())
      .filter(Boolean)
  ));

  const scrollToSection = id => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="portal-subpage sof-guide-page">
      <div className="portal-page-hero sof-hero-split">
        <div className="sof-hero-copy">
          <div className="portal-page-badge"><NavIcon name="sof" size={16} /><span>SOF OLYMPIAD GUIDE</span></div>
          <h1>SOF {selectedGuide.code} Guide for Classes 1–12</h1>
          <p>What the {selectedGuide.name} ({selectedGuide.code}) looks like, exam pattern &amp; marks, Level 1 &amp; Level 2 rules, syllabus chapters, and how to prepare calmly.</p>
          <div className="sof-toc-pills" aria-label="Jump to guide sections">
            <button type="button" onClick={() => scrollToSection('g-what')}><NavIcon name="about" size={13} />What is {selectedGuide.code}</button>
            <button type="button" onClick={() => scrollToSection('g-pattern')}><NavIcon name="layers" size={13} />Exam Pattern</button>
            <button type="button" onClick={() => scrollToSection('g-levels')}><NavIcon name="award" size={13} />Levels &amp; Awards</button>
            {syllabusEntries.length > 0 && <button type="button" onClick={() => scrollToSection('g-syl')}><NavIcon name="topic" size={13} />Syllabus</button>}
            <button type="button" onClick={() => scrollToSection('g-tips')}><NavIcon name="calendar" size={13} />Prep Plan</button>
            <button type="button" onClick={() => scrollToSection('g-day')}><NavIcon name="check" size={13} />Exam Day</button>
          </div>
        </div>
        <div className="sof-hero-art-wrap">
          <SofGuideArtwork />
        </div>
      </div>

      <div className="sof-tabs-bar" role="tablist" aria-label="Olympiad categories">
        {SOF_OLYMPIAD_GUIDE.map(o => (
          <button
            key={o.code}
            type="button"
            role="tab"
            aria-selected={activeCode === o.code}
            className={`sof-tab-pill ${activeCode === o.code ? 'is-active' : ''}`}
            onClick={() => setActiveCode(o.code)}
          >
            <NavIcon name="sof" size={14} />
            <span>{o.code}</span>
          </button>
        ))}
      </div>

      {/* Section 1: What is IMO/SOF + 4 Key Stats */}
      <div className="sof-detail-card sof-what-grid" id="g-what">
        <div>
          <span className="eyebrow">{selectedGuide.code} OVERVIEW · {selectedGuide.classes.toUpperCase()}</span>
          <h2>What is the {selectedGuide.code}?</h2>
          <p className="muted" style={{ marginBottom: 12 }}>{selectedGuide.focus}</p>
          <div className="portal-page-actions">
            <button type="button" className="next-step-cta" onClick={() => onOpenPracticeOlympiad?.(selectedGuide.code)}>
              Practice {selectedGuide.code} Now →
            </button>
            <span className="sof-live-pill">
              {selectedClass
                ? `${liveCount} live test${liveCount === 1 ? '' : 's'} in Class ${selectedClass}`
                : (isAvailableForClass ? 'Active in catalog' : selectedGuide.classes)}
            </span>
          </div>
        </div>
        <div className="sof-stat-sandcard">
          <div className="sof-stat-box">
            <span className="sof-stat-icon tone-blue"><NavIcon name="mock" size={18} /></span>
            <strong>60 min</strong>
            <span>Exam duration</span>
          </div>
          <div className="sof-stat-box">
            <span className="sof-stat-icon tone-purple"><NavIcon name="layers" size={18} /></span>
            <strong>{selectedGuide.sectionsCount}</strong>
            <span>Structured parts</span>
          </div>
          <div className="sof-stat-box">
            <span className="sof-stat-icon tone-orange"><NavIcon name="pyq" size={18} /></span>
            <strong>{selectedGuide.patternLower ? '35 / 50' : '50'}</strong>
            <span>{selectedGuide.questions}</span>
          </div>
          <div className="sof-stat-box">
            <span className="sof-stat-icon tone-teal"><NavIcon name="shield" size={18} /></span>
            <strong>0</strong>
            <span>Negative marking</span>
          </div>
        </div>
      </div>

      {/* Section 2: Exam Pattern Tables */}
      <div className="sof-section-block" id="g-pattern">
        <div className="sof-section-heading">
          <NavIcon name="layers" size={20} />
          <div>
            <h2>Exam pattern (Level 1)</h2>
            <p className="muted small">The Achievers Section carries higher-order thinking questions worth more marks. Check the official SOF website for any yearly updates.</p>
          </div>
        </div>
        <div className={`sof-patterns-grid ${!selectedGuide.patternLower ? 'single-col' : ''}`}>
          {selectedGuide.patternLower && (
            <PatternTableCard
              title="Classes 1 to 4"
              rows={selectedGuide.patternLower}
            />
          )}
          <PatternTableCard
            title={selectedGuide.patternLower ? 'Classes 5 to 12' : 'Classes 11 to 12'}
            rows={selectedGuide.patternUpper}
          />
        </div>
      </div>

      {/* Section 3: Levels & Awards */}
      <div className="sof-section-block" id="g-levels">
        <div className="sof-section-heading">
          <NavIcon name="award" size={20} />
          <div>
            <h2>Levels, Qualification &amp; Recognition</h2>
            <p className="muted small">{selectedGuide.twoLevel ? `${selectedGuide.code} runs across two levels from Class 3 onwards.` : `${selectedGuide.code} is evaluated cleanly in a single Level 1 round.`}</p>
          </div>
        </div>
        <div className="portal-feature-grid">
          <article className="portal-feature-card tone-orange">
            <span className="sof-level-tag level-1">LEVEL 1</span>
            <h3>For All Participating Classes</h3>
            <p>Held in participating schools (offline pen-and-paper in English). Every participant receives a Certificate of Participation &amp; Student Performance Report (SPR). Classes 1 &amp; 2 are ranked on Level 1 only.</p>
          </article>
          <article className="portal-feature-card tone-blue">
            <span className="sof-level-tag level-2">{selectedGuide.twoLevel ? 'LEVEL 2' : 'AWARDS & MEDALS'}</span>
            <h3>{selectedGuide.twoLevel ? 'From Class 3 Upwards' : 'School, Zonal & International Ranks'}</h3>
            <p>
              {selectedGuide.twoLevel
                ? 'Top 5% class-wise qualifiers (minimum 50% score), top 25 zonal rankers, or school class toppers advance to Level 2 for International & Zonal medals, cash prizes, and scholarships (GCSS / AES).'
                : 'High achievers earn School Gold Medals of Excellence, Medals of Distinction, Zonal Rank Certificates, and international recognition directly from Level 1.'}
            </p>
          </article>
        </div>
      </div>

      {/* Section 4: Syllabus */}
      {(syllabusEntries.length > 0 || liveClassChapters.length > 0) && (
        <div className="sof-section-block" id="g-syl">
          <div className="sof-section-heading">
            <NavIcon name="topic" size={20} />
            <div>
              <h2>{selectedGuide.code} Syllabus Covered on OlympIQ</h2>
              <p className="muted small">Core SOF topics organized class-by-class along with chapters published in your Question Bank.</p>
            </div>
          </div>
          {liveClassChapters.length > 0 && (
            <div className="sof-detail-card" style={{ marginBottom: 14 }}>
              <strong>Live Chapters in Class {selectedClass} ({selectedGuide.code})</strong>
              <div className="sof-section-chips">
                {liveClassChapters.map(ch => <span key={ch} className="sof-section-chip">{ch}</span>)}
              </div>
            </div>
          )}
          {syllabusEntries.length > 0 && (
            <div className="sof-syllabus-grid">
              {syllabusEntries.map(([clsNum, chapters]) => (
                <div key={clsNum} className="sof-syllabus-card">
                  <h3>Class {clsNum}</h3>
                  <div className="sof-syllabus-chips">
                    {chapters.map(topic => <span key={topic}>{topic}</span>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Section 5: Simple Preparation Plan */}
      <div className="sof-section-block" id="g-tips">
        <div className="sof-section-heading">
          <NavIcon name="calendar" size={20} />
          <div>
            <h2>A Simple 8-Week Preparation Plan</h2>
            <p className="muted small">Steady bite-sized practice beats last-minute stress every time.</p>
          </div>
        </div>
        <div className="portal-feature-grid">
          <article className="portal-feature-card tone-teal">
            <span className="sof-level-tag level-2">8–6 WEEKS BEFORE</span>
            <h3>Build Basics</h3>
            <p>One chapter a day in Topic Practice. Start with Easy questions and step up to Olympiad level once you consistently score 8/10.</p>
          </article>
          <article className="portal-feature-card tone-purple">
            <span className="sof-level-tag level-2">6–2 WEEKS BEFORE</span>
            <h3>Mix &amp; Time</h3>
            <p>Attempt two timed mocks and one previous-year pattern set each week. Review explanations and bookmark tricky puzzles for revision.</p>
          </article>
          <article className="portal-feature-card tone-orange">
            <span className="sof-level-tag level-1">LAST 2 WEEKS</span>
            <h3>Full Papers</h3>
            <p>Take full-length 60-minute simulations in one calm sitting, then revise your weakest chapters using the Performance analytics tab.</p>
          </article>
        </div>
      </div>

      {/* Section 6: Exam Day Checklist */}
      <div className="sof-detail-card sof-exam-day-card" id="g-day">
        <div className="sof-section-heading">
          <NavIcon name="check" size={20} />
          <div>
            <h2>On Exam Day — Golden Checklist</h2>
          </div>
        </div>
        <ul className="sof-checklist">
          <li><NavIcon name="check" size={16} /><span>Read each question twice; small words like &ldquo;not&rdquo;, &ldquo;except&rdquo;, and &ldquo;greatest&rdquo; matter most.</span></li>
          <li><NavIcon name="check" size={16} /><span>Solve easy &amp; confident questions first, then return to tricky Achievers Section puzzles.</span></li>
          <li><NavIcon name="check" size={16} /><span>There is <strong>no negative marking</strong> in SOF exams — never leave any question unattempted!</span></li>
          <li><NavIcon name="check" size={16} /><span>Keep the final 5 minutes free to double-check your Question Palette / OMR markings carefully.</span></li>
        </ul>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Official dates, registration &amp; sample papers:{' '}
          <a href="https://www.sofworld.org" target="_blank" rel="noreferrer" className="sof-official-link">sofworld.org ↗</a>
          {' '}· OlympIQ is an independent preparation platform and is not affiliated with the Science Olympiad Foundation.
        </p>
      </div>
      {footerNode}
    </section>
  );
}

export function PrepGuidePage({
  classes = [1, 2, 3, 4, 5],
  selectedClass,
  onClassChange,
  onOpenHome,
  onOpenMode,
  launchTarget = null,
  footerNode = null
}) {
  const availableClassNumbers = classes.length ? classes : [1, 2, 3, 4, 5];
  const savedPrep = (() => {
    try { return JSON.parse(sessionStorage.getItem('examly_prep_guide_state') || 'null'); }
    catch { return null; }
  })();
  const [prepClass, setPrepClass] = useState(() => String(savedPrep?.prepClass || selectedClass || availableClassNumbers[0] || '5'));
  const [prepSubject, setPrepSubject] = useState(() => (PREP_LESSON_SUBJECTS.some(s => s.id === savedPrep?.prepSubject) ? savedPrep.prepSubject : 'maths'));
  const [stage, setStage] = useState(() => (savedPrep?.stage === 'player' ? 'player' : 'select'));
  const [activeChapterIdx, setActiveChapterIdx] = useState(() => (Number.isInteger(savedPrep?.activeChapterIdx) ? Math.max(0, savedPrep.activeChapterIdx) : 0));
  const [completedChapters, setCompletedChapters] = useState([]);
  const [customLessons, setCustomLessons] = useState([]);
  const [bandKey, setBandKey] = useState(() => (PREP_ROADMAP_BANDS[savedPrep?.bandKey] ? savedPrep.bandKey : 'middle'));
  const lastLaunchSeqRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetch('/api/lessons')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (active && Array.isArray(data?.lessons)) {
          setCustomLessons(data.lessons);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!launchTarget || !launchTarget.seq || launchTarget.seq === lastLaunchSeqRef.current) return;
    lastLaunchSeqRef.current = launchTarget.seq;
    const nextClass = String(launchTarget.classNumber || prepClass || availableClassNumbers[0] || '5');
    const nextSubject = PREP_LESSON_SUBJECTS.some(s => s.id === launchTarget.subjectId) ? launchTarget.subjectId : prepSubject;
    const targetList = getChaptersForSelection(nextClass, nextSubject, customLessons);
    const needle = String(launchTarget.chapterName || '').trim().toLowerCase();
    let matchIdx = targetList.findIndex(ch => ch.name.toLowerCase() === needle);
    if (matchIdx < 0 && needle) {
      matchIdx = targetList.findIndex(ch => ch.name.toLowerCase().includes(needle) || needle.includes(ch.name.toLowerCase()));
    }
    setPrepClass(nextClass);
    setPrepSubject(nextSubject);
    setActiveChapterIdx(Math.max(0, matchIdx));
    onClassChange?.(nextClass);
    setStage('player');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [launchTarget, customLessons]);

  useEffect(() => {
    try {
      sessionStorage.setItem('examly_prep_guide_state', JSON.stringify({
        prepClass,
        prepSubject,
        stage,
        activeChapterIdx,
        bandKey
      }));
    } catch {}
  }, [prepClass, prepSubject, stage, activeChapterIdx, bandKey]);

  const activeBand = PREP_ROADMAP_BANDS[bandKey];
  const subjectMeta = PREP_LESSON_SUBJECTS.find(s => s.id === prepSubject) || PREP_LESSON_SUBJECTS[0];
  const chapters = getChaptersForSelection(prepClass, prepSubject, customLessons);
  const currentIdx = Math.min(activeChapterIdx, Math.max(0, chapters.length - 1));
  const currentChapter = chapters[currentIdx] || chapters[0];
  const prevChapter = currentIdx > 0 ? chapters[currentIdx - 1] : null;
  const nextChapter = currentIdx < chapters.length - 1 ? chapters[currentIdx + 1] : null;

  const lessonAvailability = availableClassNumbers.map(clsNum => ({
    classNumber: Number(clsNum),
    count: getChaptersForSelection(clsNum, prepSubject, customLessons).length
  }));

  function openPlayerFor(clsNum = prepClass, subjId = prepSubject, idx = 0) {
    setPrepClass(String(clsNum));
    setPrepSubject(subjId);
    setActiveChapterIdx(idx);
    onClassChange?.(String(clsNum));
    setStage('player');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleContinueSubmit(e) {
    e.preventDefault();
    if (!prepClass || !prepSubject) return;
    openPlayerFor(prepClass, prepSubject, 0);
  }

  function markCompleted(chapterName) {
    const key = `${prepClass}-${prepSubject}-${chapterName}`;
    setCompletedChapters(prev => (prev.includes(key) ? prev : [...prev, key]));
  }

  if (stage === 'player' && currentChapter) {
    return (
      <section className="portal-subpage prep-guide-page">
        <div className="prep-crumb">
          <button type="button" onClick={onOpenHome}>Home</button>
          <span>/</span>
          <button type="button" onClick={() => setStage('select')}>Preparation Guide</button>
          <span>/</span>
          <strong>Class {prepClass} · {subjectMeta.label}</strong>
        </div>

        <div className="portal-page-hero prep-player-hero">
          <div className="sof-detail-head">
            <div>
              <div className="portal-page-badge"><NavIcon name="video" size={16} /><span>INTERACTIVE AUDIO LESSONS · CLASS {prepClass}</span></div>
              <h1>Class {prepClass} {subjectMeta.label} — Animated Lessons</h1>
              <p>{chapters.length} interactive chapter lessons with live animations, synced voice narration &amp; quick checks.</p>
            </div>
            <button type="button" className="portal-outline-btn" onClick={() => setStage('select')}>
              ← Change class or subject
            </button>
          </div>
        </div>

        <div className="prep-player-layout">
          <div className="prep-player-main">
            <InteractiveLessonPlayer
              classNumber={prepClass}
              subject={subjectMeta.label}
              chapter={currentChapter.name}
              customLessons={customLessons}
              onCompletedChapter={markCompleted}
            />

            <div className="sof-detail-card">
              <div className="sof-detail-head">
                <div>
                  <span className="sof-live-pill">Chapter {currentIdx + 1} of {chapters.length} · {currentChapter.duration}</span>
                  <h2 style={{ marginTop: 10 }}>{currentChapter.name}</h2>
                  <p className="muted" style={{ margin: '4px 0 0' }}>Class {prepClass} · {subjectMeta.label} · Animated Interactive Lesson + Voiceover</p>
                </div>
              </div>
              <div className="portal-page-actions">
                {prevChapter && (
                  <button
                    type="button"
                    className="portal-outline-btn"
                    onClick={() => setActiveChapterIdx(currentIdx - 1)}
                  >
                    ← {prevChapter.name}
                  </button>
                )}
                {nextChapter && (
                  <button
                    type="button"
                    className="prep-continue-btn"
                    onClick={() => setActiveChapterIdx(currentIdx + 1)}
                  >
                    Next: {nextChapter.name} →
                  </button>
                )}
                <button
                  type="button"
                  className="next-step-cta"
                  onClick={() => onOpenMode?.('topic', prepClass)}
                >
                  Take the {currentChapter.name} Test →
                </button>
              </div>
            </div>
          </div>

          <aside className="prep-playlist-card" aria-label="Chapter lesson playlist">
            <div className="prep-playlist-head">
              <NavIcon name="prep" size={18} />
              <div>
                <span className="eyebrow">CHAPTERS</span>
                <h3>Lessons ({chapters.length})</h3>
              </div>
            </div>
            <ol className="prep-playlist-list">
              {chapters.map((item, idx) => {
                const isActive = idx === currentIdx;
                const done = completedChapters.includes(`${prepClass}-${prepSubject}-${item.name}`);
                return (
                  <li key={item.name}>
                    <button
                      type="button"
                      className={`prep-playlist-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveChapterIdx(idx)}
                      aria-current={isActive ? 'true' : undefined}
                    >
                      <span className="prep-playlist-num">{done ? '✓' : idx + 1}</span>
                      <span className="prep-playlist-meta">
                        <strong>{item.name}</strong>
                        <small>{isActive ? 'Active lesson' : done ? `Completed · ${item.duration}` : `${item.duration} interactive audio`}</small>
                      </span>
                      <NavIcon name="play" size={14} />
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
        {footerNode}
      </section>
    );
  }

  return (
    <section className="portal-subpage prep-guide-page">
      <div className="prep-crumb">
        <button type="button" onClick={onOpenHome}>Home</button>
        <span>/</span>
        <strong>Preparation Guide</strong>
      </div>

      <div className="prep-selector-grid">
        <div className="sof-detail-card prep-form-card">
          <div className="portal-page-badge"><NavIcon name="video" size={16} /><span>INTERACTIVE PREPARATION GUIDE</span></div>
          <h1>Preparation Guide – Select Your Class and Subject</h1>
          <p className="muted">Explore animated visual lessons with audio narration for each chapter, then test yourself right away.</p>

          <form className="prep-guide-form" onSubmit={handleContinueSubmit}>
            <label className="prep-field">
              <span>Select Class</span>
              <span className="select-control">
                <select value={prepClass} onChange={e => setPrepClass(e.target.value)} required>
                  {availableClassNumbers.map(c => (
                    <option key={c} value={c}>Class {c}</option>
                  ))}
                </select>
                <span className="select-control-arrow" aria-hidden="true" />
              </span>
            </label>

            <label className="prep-field">
              <span>Select Subject</span>
              <span className="select-control">
                <select value={prepSubject} onChange={e => setPrepSubject(e.target.value)} required>
                  {PREP_LESSON_SUBJECTS.map(s => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
                <span className="select-control-arrow" aria-hidden="true" />
              </span>
            </label>

            <button type="submit" className="next-step-cta" style={{ width: '100%' }} disabled={!prepClass || !prepSubject}>
              Start Interactive Lessons →
            </button>
            <p className="muted small" style={{ margin: 0 }}>
              Ready — {chapters.length} animated interactive lessons with voice narration ready for Class {prepClass} {subjectMeta.label}.
            </p>
          </form>
        </div>

        <div className="prep-side-stack">
          <div className="sof-exam-day-card sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="prep" size={20} />
              <div><h2>How Interactive Lessons Work</h2></div>
            </div>
            <ul className="sof-checklist">
              <li><NavIcon name="check" size={16} /><span>Pick your class and subject, then press <strong>Start Interactive Lessons</strong>.</span></li>
              <li><NavIcon name="check" size={16} /><span>Tap <strong>Play With Audio</strong> for animated diagrams, live subtitles &amp; spoken explanation.</span></li>
              <li><NavIcon name="check" size={16} /><span>Answer the built-in <strong>Quick Check</strong> puzzle and jump straight to the chapter test.</span></li>
            </ul>
          </div>

          <div className="sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="video" size={20} />
              <div><h2>Interactive Lessons Available</h2></div>
            </div>
            <div className="prep-avail-list">
              {lessonAvailability.map(row => (
                <button
                  key={row.classNumber}
                  type="button"
                  className="prep-avail-row"
                  onClick={() => openPlayerFor(row.classNumber, prepSubject, 0)}
                >
                  <span>Class {row.classNumber} · {subjectMeta.label}</span>
                  <strong className="has-videos">
                    {row.count} animated lessons →
                  </strong>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="sof-detail-card">
        <div className="sof-tabs-bar">
          {Object.entries(PREP_ROADMAP_BANDS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              className={`sof-tab-pill ${bandKey === key ? 'is-active' : ''}`}
              onClick={() => setBandKey(key)}
            >
              <NavIcon name="calendar" size={14} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 0 }}>{activeBand.goal}</p>
        <div className="prep-weekly-list">
          {activeBand.weeklyPlan.map(row => (
            <div key={row.day} className="prep-weekly-row">
              <strong>{row.day}</strong>
              <span>{row.task}</span>
            </div>
          ))}
        </div>
      </div>
      {footerNode}
    </section>
  );
}

function filterTestsForSubjectTab(subjects = [], subjectTab = 'maths') {
  const tab = String(subjectTab || '').toLowerCase();
  if (!subjects.length || !tab) return subjects;
  return subjects.filter(item => {
    const subj = String(item.subject || '').toLowerCase();
    const oly = String(item.olympiad || '').toUpperCase();
    if (tab === 'english') return subj.includes('english') || oly === 'IEO';
    if (tab === 'science') return subj.includes('science') || oly === 'NSO';
    if (tab === 'maths') return subj.includes('math') || oly === 'IMO';
    return true;
  });
}

function resolveBestTestForKeyword(subjects = [], keyword = '', subjectTab = '') {
  const scoped = subjectTab ? filterTestsForSubjectTab(subjects, subjectTab) : subjects;
  if (!scoped.length) return null;
  const q = String(keyword || '').toLowerCase().trim();
  if (!q) return scoped[0];
  const tokens = q.split(/[\s,&/+-]+/).filter(w => w.length > 2);
  const direct = scoped.find(item => {
    const hay = `${item.testName || ''} ${item.chapter || ''} ${item.subject || ''} ${item.olympiad || ''}`.toLowerCase();
    return hay.includes(q) || tokens.some(t => hay.includes(t));
  });
  return direct || scoped[0];
}

function getBestPercentageForTest(examHistory = [], test = null, fallbackClass = '') {
  if (!examHistory.length) return null;
  const matched = examHistory.filter(h => {
    if (fallbackClass && String(h.classNumber || '') !== String(fallbackClass)) return false;
    if (!test) return true;
    const hName = String(h.examName || '').toLowerCase();
    const tName = String(test.testName || test.subject || '').toLowerCase();
    return (h.testId && test.testId && h.testId === test.testId) || (tName && hName.includes(tName)) || (h.subject && test.subject && h.subject === test.subject);
  });
  if (!matched.length) return null;
  return Math.max(...matched.map(h => Math.round(Number(h.percentage ?? 0))));
}

const SECTION_DESCRIPTIONS = {
  'Logical Reasoning': 'Patterns, odd-one-out, coding, mirror figures & ranking puzzles.',
  'Mathematical Reasoning': 'Core number theory, fractions, algebra, geometry & logic.',
  'Everyday Mathematics': 'Money, measurement, time, calendars & data handling word problems.',
  'Achievers Section': 'Higher-Order Thinking (HOTS) multi-step Olympiad questions (double/triple marks).'
};

export function TopicPracticePage({
  classes = [],
  classCounts = {},
  selectedClass,
  onClassChange,
  subjects = [],
  loading = false,
  student = null,
  examHistory = [],
  onStartTest,
  onStartGuest,
  onOpenHome,
  onOpenPracticeHub,
  onOpenPrepLesson,
  classPillsNode,
  footerNode = null
}) {
  const [difficulty, setDifficulty] = useState('all');
  const [selectedSubjectTab, setSelectedSubjectTab] = useState('maths');
  const chapters = getChaptersForSelection(selectedClass || 5, selectedSubjectTab);
  const sectionOfChapter = title => {
    const t = title.toLowerCase();
    if (t.includes('logic') || t.includes('pattern')) return 'Logical Reasoning';
    if (t.includes('money') || t.includes('measure') || t.includes('length') || t.includes('time') || t.includes('data')) return 'Everyday Mathematics';
    if (t.includes('achiever')) return 'Achievers Section';
    return 'Mathematical Reasoning';
  };
  const difficultyOfChapter = (title, idx, total) => {
    const t = String(title || '').toLowerCase();
    if (/achiever|hots|olympiad|puzzle|algebra|trigonometr|mensuration|probability|electricity|magnetic|force/.test(t)) return 'hard';
    if (/reasoning|pattern|fraction|decimal|percent|ratio|time|money|data|geometry|digestive|matter|tenses|comprehension/.test(t)) return 'medium';
    if (idx < Math.max(2, Math.ceil(total / 3))) return 'easy';
    if (idx >= Math.max(2, Math.floor((total * 2) / 3))) return 'hard';
    return 'medium';
  };
  const difficultyLabels = { easy: 'Easy', medium: 'Medium', hard: 'Olympiad' };
  const enrichedChapters = chapters.map((ch, idx) => ({
    ...ch,
    idx,
    diff: difficultyOfChapter(ch.name, idx, chapters.length)
  }));
  const visibleChapters = difficulty === 'all'
    ? enrichedChapters
    : enrichedChapters.filter(ch => ch.diff === difficulty);

  function launchChapter(chapterName) {
    const matched = resolveBestTestForKeyword(subjects, chapterName, selectedSubjectTab);
    if (matched) {
      if (student) onStartTest?.(matched);
      else onStartGuest?.(matched);
    } else {
      onOpenPrepLesson?.(chapterName, selectedSubjectTab, selectedClass);
    }
  }

  return (
    <section className="portal-subpage">
      <div className="prep-crumb">
        <button type="button" onClick={onOpenHome}>Home</button>
        <span>/</span>
        <button type="button" onClick={onOpenPracticeHub}>Practice</button>
        <span>/</span>
        <strong>Topic Practice</strong>
      </div>

      <div className="portal-page-hero">
        <div className="portal-page-badge"><NavIcon name="topic" size={16} /><span>TOPIC PRACTICE · BY CHAPTER</span></div>
        <h1>Topic Practice — Class {selectedClass || 5}</h1>
        <p>Practise one chapter at a time. Check interactive animations, clear explanations, and sharpen your weak chapters before full mock exams.</p>

        <div className="tp-controls-bar">
          <label className="prep-field">
            <span>Class</span>
            <span className="select-control">
              <select value={selectedClass} onChange={e => onClassChange?.(e.target.value)}>
                {(classes.length ? classes : [1, 2, 3, 4, 5]).map(c => (
                  <option key={c} value={c}>Class {c}{classCounts[c] ? ` (${classCounts[c]} tests)` : ''}</option>
                ))}
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>

          <label className="prep-field">
            <span>Subject</span>
            <span className="select-control">
              <select value={selectedSubjectTab} onChange={e => setSelectedSubjectTab(e.target.value)}>
                <option value="maths">Mathematics</option>
                <option value="science">Science</option>
                <option value="english">English</option>
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>

          <div className="tp-diff-wrap">
            <span className="tp-diff-label">Difficulty</span>
            <div className="tp-diff-seg" role="group" aria-label="Filter difficulty">
              {[['all', 'All'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Olympiad']].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={difficulty === id ? 'is-active' : ''}
                  onClick={() => setDifficulty(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {classPillsNode}
      </div>

      {loading ? (
        <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading Class {selectedClass} chapters…</span></div>
      ) : visibleChapters.length === 0 ? (
        <div className="empty filter-empty-state">
          <span>No {difficultyLabels[difficulty] || ''} chapters found for Class {selectedClass}.</span>
          <button type="button" className="portal-outline-btn tp-btn-sm" onClick={() => setDifficulty('all')}>Show All Chapters</button>
        </div>
      ) : (
        <div className="tp-chap-grid">
          {visibleChapters.map(ch => {
            const matched = resolveBestTestForKeyword(subjects, ch.name, selectedSubjectTab);
            const bestPct = matched ? getBestPercentageForTest(examHistory, matched, selectedClass) : null;
            return (
              <article key={ch.name} className="tp-chap-card">
                <div className="tp-chap-top">
                  <span className="tp-chap-num">{ch.idx + 1}</span>
                  <div>
                    <h3>{ch.name}</h3>
                    <div className="tp-chap-submeta">
                      <small>{sectionOfChapter(ch.name)}</small>
                      <span className={`tp-diff-pill diff-${ch.diff}`}>{difficultyLabels[ch.diff]}</span>
                    </div>
                  </div>
                </div>
                <div className="tp-chap-meter">
                  <div className="tp-chap-meta-row">
                    <span>{matched ? `${matched.count} Qs · ${matched.testName || matched.subject}` : 'Interactive Lesson Ready'}</span>
                    <strong>{bestPct !== null ? `${bestPct}% best` : 'Ready'}</strong>
                  </div>
                  <div className="tp-meter-track">
                    <span style={{ width: `${bestPct !== null ? bestPct : 0}%` }} />
                  </div>
                </div>
                <div className="tp-chap-actions">
                  <button type="button" className="next-step-cta tp-btn-sm" onClick={() => launchChapter(ch.name)}>
                    {matched ? 'Practise Now →' : 'Quick Check →'}
                  </button>
                  <button type="button" className="portal-outline-btn tp-btn-sm" onClick={() => onOpenPrepLesson?.(ch.name, selectedSubjectTab, selectedClass)}>
                    🎧 Audio Lesson
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {footerNode}
    </section>
  );
}

export function MockTestPage({
  classes = [],
  classCounts = {},
  selectedClass,
  onClassChange,
  subjects = [],
  loading = false,
  student = null,
  examHistory = [],
  onStartTest,
  onStartGuest,
  onOpenHome,
  onOpenPracticeHub,
  classPillsNode,
  footerNode = null
}) {
  const clsNum = Number(selectedClass) || 5;
  const isLower = clsNum <= 4;
  const patternRows = SOF_OLYMPIAD_GUIDE[0][isLower ? 'patternLower' : 'patternUpper'];
  const totalQ = patternRows.reduce((s, r) => s + r.q, 0);
  const totalM = patternRows.reduce((s, r) => s + r.q * r.m, 0);

  function launchMock(testObj) {
    const target = testObj || subjects[0];
    if (!target) return;
    if (student) onStartTest?.(target);
    else onStartGuest?.(target);
  }

  return (
    <section className="portal-subpage">
      <div className="prep-crumb">
        <button type="button" onClick={onOpenHome}>Home</button>
        <span>/</span>
        <button type="button" onClick={onOpenPracticeHub}>Practice</button>
        <span>/</span>
        <strong>Mock Test</strong>
      </div>

      <div className="portal-page-hero">
        <div className="portal-page-badge"><NavIcon name="mock" size={16} /><span>MOCK TESTS · EXAM STYLE</span></div>
        <h1>Mock Tests — Class {selectedClass || 5}</h1>
        <p>Exam-style papers for Class {selectedClass || 5}, timed like the real SOF Olympiad Level 1. Answers and full explanations unlock right after submission.</p>
        <div className="tp-controls-bar">
          <label className="prep-field">
            <span>Class</span>
            <span className="select-control">
              <select value={selectedClass} onChange={e => onClassChange?.(e.target.value)}>
                {(classes.length ? classes : [1, 2, 3, 4, 5]).map(c => (
                  <option key={c} value={c}>Class {c}{classCounts[c] ? ` (${classCounts[c]} tests)` : ''}</option>
                ))}
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>
        </div>
        {classPillsNode}
      </div>

      <div className="mock-layout">
        <div className="mock-main-col">
          <div className="sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="mock" size={20} />
              <div>
                <h2>Available Mock Tests ({subjects.length})</h2>
                <p className="muted small">Timed Olympiad simulations for Class {selectedClass || 5} · {totalQ} Qs / {totalM} Marks benchmark</p>
              </div>
            </div>

            {loading ? (
              <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading mock tests…</span></div>
            ) : subjects.length === 0 ? (
              <div className="empty">No mock tests published for Class {selectedClass} yet. Try switching class above or publish tests from Admin Console.</div>
            ) : (
              <div className="tlist">
                {subjects.map((test, idx) => {
                  const bestPct = getBestPercentageForTest(examHistory, test, selectedClass);
                  return (
                    <div key={test.testId || test.subject || idx} className="trow">
                      <div className="trow-ico"><NavIcon name="mock" size={18} /></div>
                      <div className="trow-info">
                        <h4>{test.testName || test.subject}</h4>
                        <p>{test.olympiad ? `${test.olympiad} · ` : ''}{test.count} Qs · {test.durationMinutes || 5} min · {test.totalMarks || test.count} Marks{test.accessType === 'premium' ? ' · ★ Premium' : ' · Free'}</p>
                      </div>
                      <div className="trow-best">
                        {bestPct !== null ? <><span>Best</span><strong>{bestPct}%</strong></> : <span>Not attempted</span>}
                      </div>
                      <button
                        type="button"
                        className={bestPct !== null ? 'portal-outline-btn tp-btn-sm' : 'next-step-cta tp-btn-sm'}
                        onClick={() => launchMock(test)}
                      >
                        {test.locked ? '🔒 Unlock' : bestPct !== null ? 'Retake' : 'Start →'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="layers" size={20} />
              <div>
                <h2>Section Focus Drills</h2>
                <p className="muted small">Sharpen one paper section at a time (10–15 min focused sets)</p>
              </div>
            </div>
            <div className="tlist">
              {patternRows.map(sec => (
                <div key={sec.section} className="trow">
                  <div className="trow-ico is-teal"><NavIcon name="practice" size={18} /></div>
                  <div className="trow-info">
                    <h4>{sec.section}</h4>
                    <p>{sec.q} Qs in real exam · {sec.m} mark{sec.m > 1 ? 's' : ''} each · {SECTION_DESCRIPTIONS[sec.section.replace(' (HOTS)', '')] || 'Concept & analytical practice'}</p>
                  </div>
                  <button
                    type="button"
                    className="prep-continue-btn tp-btn-sm"
                    disabled={!subjects.length}
                    onClick={() => launchMock(resolveBestTestForKeyword(subjects, sec.section))}
                  >
                    Practise →
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="mock-side-col">
          <PatternTableCard title={`Class ${selectedClass || 5} Exam Pattern`} rows={patternRows} />
          <div className="sof-exam-day-card sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="check" size={18} />
              <div><h2>Before You Start</h2></div>
            </div>
            <ul className="sof-checklist">
              <li><NavIcon name="check" size={15} /><span>Sit at a quiet desk with rough paper and a pencil.</span></li>
              <li><NavIcon name="check" size={15} /><span>Timer starts when you press Start Exam and auto-submits cleanly on expiry.</span></li>
              <li><NavIcon name="check" size={15} /><span>Unattempted question tiles show an orange border in the Question Palette.</span></li>
              <li><NavIcon name="check" size={15} /><span>Full answers, explanations &amp; downloadable Result PDF unlock immediately after submit.</span></li>
            </ul>
          </div>
        </aside>
      </div>
      {footerNode}
    </section>
  );
}

export function PreviousYearPage({
  classes = [],
  classCounts = {},
  selectedClass,
  onClassChange,
  subjects = [],
  loading = false,
  student = null,
  examHistory = [],
  onStartTest,
  onStartGuest,
  onOpenHome,
  onOpenPracticeHub,
  classPillsNode,
  footerNode = null
}) {
  const clsNum = Number(selectedClass) || 5;
  const isLower = clsNum <= 4;
  const patternRows = SOF_OLYMPIAD_GUIDE[0][isLower ? 'patternLower' : 'patternUpper'];
  const totalQ = patternRows.reduce((s, r) => s + r.q, 0);
  const pyqYears = [2025, 2024, 2023, 2022, 2021];

  const matchingPyqTests = subjects.filter(s => /past|previous|pyq|202\d/i.test(`${s.testName || ''} ${s.chapter || ''}`));

  function launchPyq(preferredTest) {
    const target = preferredTest || matchingPyqTests[0] || subjects[0];
    if (!target) return;
    if (student) onStartTest?.(target);
    else onStartGuest?.(target);
  }

  return (
    <section className="portal-subpage">
      <div className="prep-crumb">
        <button type="button" onClick={onOpenHome}>Home</button>
        <span>/</span>
        <button type="button" onClick={onOpenPracticeHub}>Practice</button>
        <span>/</span>
        <strong>Previous Year Questions</strong>
      </div>

      <div className="portal-page-hero">
        <div className="portal-page-badge"><NavIcon name="pyq" size={16} /><span>PREVIOUS YEAR QUESTIONS · PAST PAPERS</span></div>
        <h1>Previous Year Questions — Class {selectedClass || 5}</h1>
        <p>Year-wise practice papers for Class {selectedClass || 5}, modelled on SOF Olympiad section weights and past-paper difficulty.</p>
        <div className="tp-controls-bar">
          <label className="prep-field">
            <span>Class</span>
            <span className="select-control">
              <select value={selectedClass} onChange={e => onClassChange?.(e.target.value)}>
                {(classes.length ? classes : [1, 2, 3, 4, 5]).map(c => (
                  <option key={c} value={c}>Class {c}{classCounts[c] ? ` (${classCounts[c]} tests)` : ''}</option>
                ))}
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>
        </div>
        {classPillsNode}
      </div>

      <div className="mock-layout">
        <div className="mock-main-col">
          <div className="sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="pyq" size={20} />
              <div>
                <h2>Year-Wise Papers (2021–2025)</h2>
                <p className="muted small">Authentic SOF pattern papers · {totalQ} questions · 60 min timed benchmark</p>
              </div>
            </div>

            {loading ? (
              <div className="empty is-loading"><span className="loading-spinner sm" aria-hidden="true" /><span>Loading papers…</span></div>
            ) : (
              <div className="tlist">
                {pyqYears.map((yr, idx) => {
                  const specific = matchingPyqTests.find(t => String(t.testName || '').includes(String(yr))) || subjects[idx % Math.max(1, subjects.length)];
                  const bestPct = specific ? getBestPercentageForTest(examHistory, specific, selectedClass) : null;
                  return (
                    <div key={yr} className="trow">
                      <div className="trow-ico is-purple"><NavIcon name="pyq" size={18} /></div>
                      <div className="trow-info">
                        <h4>Olympiad {yr} Pattern Paper — Class {selectedClass || 5}</h4>
                        <p>{specific ? `${specific.testName || specific.subject} · ${specific.count} Qs · ${specific.durationMinutes || 5} min` : `${totalQ} Qs benchmark · Select a published Class ${selectedClass} test to start`}</p>
                      </div>
                      <div className="trow-best">
                        {bestPct !== null ? <><span>Best</span><strong>{bestPct}%</strong></> : <span>Pattern paper</span>}
                      </div>
                      <button
                        type="button"
                        className="next-step-cta tp-btn-sm"
                        disabled={!subjects.length}
                        onClick={() => launchPyq(specific)}
                      >
                        Start Paper →
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <aside className="mock-side-col">
          <div className="sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="practice" size={18} />
              <div>
                <h2>Practise by Section</h2>
                <p className="muted small">Focused drills drawn across paper sections</p>
              </div>
            </div>
            <div className="pyq-sec-list">
              {patternRows.map(sec => (
                <button
                  key={sec.section}
                  type="button"
                  className="pyq-sec-card"
                  disabled={!subjects.length}
                  onClick={() => launchPyq(resolveBestTestForKeyword(subjects, sec.section))}
                >
                  <strong>{sec.section}</strong>
                  <span>{sec.q} questions in real paper · {sec.m} mark{sec.m > 1 ? 's' : ''} each →</span>
                </button>
              ))}
            </div>
          </div>

          <div className="sof-exam-day-card sof-detail-card">
            <div className="sof-section-heading">
              <NavIcon name="calendar" size={18} />
              <div><h2>How to Use Past Papers</h2></div>
            </div>
            <ul className="sof-checklist">
              <li><NavIcon name="check" size={15} /><span>Start with the oldest year and work forward to the latest paper.</span></li>
              <li><NavIcon name="check" size={15} /><span>Complete one paper a week in a single uninterrupted sitting.</span></li>
              <li><NavIcon name="check" size={15} /><span>Redo every wrong answer the next day using Practice Incorrect Questions.</span></li>
            </ul>
          </div>
        </aside>
      </div>
      {footerNode}
    </section>
  );
}

export function PracticeHubPage({
  initialOlympiad = 'all',
  classes = [],
  classCounts = {},
  selectedClass,
  onClassChange,
  subjects = [],
  applicableOlympiads = [],
  loading = false,
  student = null,
  previousIncorrectCount = 0,
  bookmarkCount = 0,
  practiceLoading = false,
  onOpenMode,
  onStartTest,
  onStartGuest,
  onStartIncorrectPractice,
  onOpenBookmarks,
  classPillsNode,
  footerNode = null
}) {
  const [olympiadFilter, setOlympiadFilter] = useState(initialOlympiad);
  const [searchQuery, setSearchQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState('all');

  const modes = [
    { id: 'topic', label: 'Topic Practice', sub: `${getChaptersForSelection(selectedClass || 5, 'maths').length} chapters · lessons & chapter drills`, icon: 'topic', cls: 'mode-topic' },
    { id: 'mock', label: 'Mock Test', sub: `${subjects.length} timed tests · full pattern & section sets`, icon: 'mock', cls: 'mode-mock' },
    { id: 'pyq', label: 'Previous Year Questions', sub: 'Year-wise papers (2021–2025) & HOTS sets', icon: 'pyq', cls: 'mode-pyq' }
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = subjects.filter(s => {
    if (olympiadFilter !== 'all' && String(s.olympiad || '').toUpperCase() !== olympiadFilter) return false;
    const isPrem = s.accessType === 'premium';
    if (accessFilter === 'free' && isPrem) return false;
    if (accessFilter === 'premium' && !isPrem) return false;
    if (normalizedQuery) {
      const haystack = `${s.testName || ''} ${s.subject || ''} ${s.chapter || ''} ${s.olympiad || ''}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  return (
    <section className="portal-subpage practice-hub-page">
      <div className="portal-page-hero">
        <div className="portal-page-badge"><NavIcon name="practice" size={16} /><span>PRACTICE STUDIO · CLASS {selectedClass || 5}</span></div>
        <h1>Practice — Class {selectedClass || 5}</h1>
        <p>Pick how you want to prepare today: practise chapter-by-chapter, take a timed Mock Test, or solve Previous Year pattern papers.</p>
      </div>

      <div className="prepare-mode-cards" style={{ marginBottom: 18 }}>
        {modes.map(m => (
          <button
            key={m.id}
            type="button"
            className={`prepare-mode-card ${m.cls}`}
            onClick={() => onOpenMode?.(m.id)}
          >
            <span className="mode-icon-circle"><NavIcon name={m.icon} size={20} /></span>
            <strong>{m.label}</strong>
            <span>{m.sub}</span>
          </button>
        ))}
      </div>

      {student && (previousIncorrectCount > 0 || bookmarkCount > 0) && (
        <div className="dashboard-quick-practice" style={{ marginBottom: 16 }}>
          {previousIncorrectCount > 0 && (
            <button type="button" className="action-outline-accent practice-cta-btn" disabled={practiceLoading} onClick={onStartIncorrectPractice}>
              <NavIcon name="refresh" size={15} />
              <span>{practiceLoading ? 'Loading practice…' : `Practice Incorrect Questions (${previousIncorrectCount})`}</span>
            </button>
          )}
          <button type="button" className="secondary bookmark-cta-btn" onClick={onOpenBookmarks}>
            <NavIcon name="bookmark" size={15} />
            <span>Bookmarked Questions ({bookmarkCount})</span>
          </button>
        </div>
      )}

      <div className="sof-detail-card">
        <div className="prep-selector-row">
          <label className="prep-field">
            <span className="prep-field-label"><NavIcon name="layers" size={13} /> Class</span>
            <span className="select-control">
              <select value={selectedClass} onChange={e => onClassChange(e.target.value)}>
                {classes.map(c => (
                  <option key={c} value={c}>Class {c}{classCounts[c] ? ` (${classCounts[c]} tests)` : ''}</option>
                ))}
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>
          <label className="prep-field">
            <span className="prep-field-label"><NavIcon name="award" size={13} /> Olympiad</span>
            <span className="select-control">
              <select value={olympiadFilter} onChange={e => setOlympiadFilter(e.target.value)}>
                <option value="all">All Olympiads ({subjects.length})</option>
                {applicableOlympiads.map(o => <option key={o.code} value={o.code}>{o.code} — {o.name}</option>)}
              </select>
              <span className="select-control-arrow" aria-hidden="true" />
            </span>
          </label>
        </div>
        <div className="practice-filter-bar">
          <div className="practice-search-wrap">
            <span className="practice-search-ico" aria-hidden="true"><NavIcon name="search" size={14} /></span>
            <input
              type="search"
              className="practice-search-input"
              placeholder="Search test, subject or chapter…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="Search practice tests"
            />
            {searchQuery && (
              <button
                type="button"
                className="practice-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear test search"
              >
                ×
              </button>
            )}
          </div>
          <div className="practice-tier-seg" role="group" aria-label="Filter tests by plan">
            {[['all', 'All'], ['free', 'Free'], ['premium', 'Premium']].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={accessFilter === id ? 'is-active' : ''}
                onClick={() => setAccessFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {classPillsNode}

        {loading ? (
          <div className="empty is-loading" style={{ marginTop: 14 }}>
            <span className="loading-spinner sm" aria-hidden="true" />
            <span>Loading Class {selectedClass} practice sets…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty filter-empty-state" style={{ marginTop: 14 }}>
            <span>No tests match this filter yet.</span>
            {(searchQuery || accessFilter !== 'all' || olympiadFilter !== 'all') && (
              <button
                type="button"
                className="portal-outline-btn tp-btn-sm"
                onClick={() => { setSearchQuery(''); setAccessFilter('all'); setOlympiadFilter('all'); }}
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="practice-catalog-bar">
              <div className="practice-catalog-lead">
                <span className="perf-head-icon tone-teal sm"><NavIcon name="sparkles" size={15} /></span>
                <strong>Available Tests ({filtered.length})</strong>
              </div>
              <div className="practice-catalog-actions">
                <span className="practice-catalog-pill">
                  <NavIcon name="mock" size={12} />
                  <span>Class {selectedClass || 5} · {olympiadFilter === 'all' ? 'All Olympiads' : olympiadFilter}</span>
                </span>
                {filtered.length > 0 && (
                  <button
                    type="button"
                    className="practice-surprise-btn"
                    onClick={() => {
                      const unlocked = filtered.filter(item => !item.locked);
                      const pool = unlocked.length ? unlocked : filtered;
                      const pick = pool[Math.floor(Math.random() * pool.length)];
                      if (pick) (student ? onStartTest?.(pick) : onStartGuest?.(pick));
                    }}
                  >
                    <NavIcon name="bolt" size={13} />
                    <span>Surprise Me!</span>
                  </button>
                )}
              </div>
            </div>
            <div className="subject-grid" style={{ marginTop: 12 }}>
              {(() => {
                let prevIdx = -1;
                return filtered.map((s, i) => {
                  const isPremium = s.accessType === 'premium';
                  const seedStr = `${s.testId || s.subject || ''}-${selectedClass || ''}-${i}`;
                  let raw = 0;
                  for (let k = 0; k < seedStr.length; k += 1) {
                    raw = (raw * 31 + seedStr.charCodeAt(k)) >>> 0;
                  }
                  let accentIdx = raw % 6;
                  if (accentIdx === prevIdx) accentIdx = (accentIdx + 1) % 6;
                  prevIdx = accentIdx;
                  return (
                    <button
                      key={s.testId || s.subject}
                      type="button"
                      className={`subject-card accent-${accentIdx} ${isPremium ? 'is-premium-test' : ''} ${s.locked ? 'is-locked' : ''}`}
                      onClick={() => (student ? onStartTest?.(s) : onStartGuest?.(s))}
                    >
                      <div className="subject-card-top">
                        <div className="subject-card-lead">
                          <span className={`subject-icon c${accentIdx}`}>{['◈', '⌬', '✳', '∑', '✦', '❖'][accentIdx]}</span>
                          <div className="subject-card-kicker">
                            {s.olympiad && <span className="subject-olympiad-pill">{s.olympiad}</span>}
                            {s.subject && <span className="subject-name-chip">{s.subject}</span>}
                          </div>
                        </div>
                        <span className={`access-badge ${isPremium ? 'premium' : 'free'}`}>
                          <NavIcon name={s.locked ? 'lock' : isPremium ? 'plans' : 'check'} size={11} />
                          <span>{isPremium ? 'PREMIUM' : 'FREE'}</span>
                        </span>
                      </div>
                      <div className="subject-card-body">
                        <strong className="subject-card-title">{s.testName || s.subject}</strong>
                        {s.chapter && <p className="subject-card-chapter">{s.chapter}</p>}
                        <div className="subject-meta-pills">
                          <span className="subject-meta-pill"><NavIcon name="help" size={11} /><b>{s.count}</b> Qs</span>
                          <span className="subject-meta-pill"><NavIcon name="mock" size={11} /><b>{s.durationMinutes || 5}</b> min</span>
                          <span className="subject-meta-pill"><NavIcon name="award" size={11} /><b>{s.totalMarks || s.count}</b> Marks</span>
                        </div>
                      </div>
                      <div className="subject-card-footer">
                        <span className="subject-cta-label">
                          <NavIcon name={s.locked ? 'lock' : 'play'} size={12} />
                          <span>{student ? (s.locked ? 'Unlock Premium' : 'Start Now') : 'Try / Start'}</span>
                        </span>
                        <span className="subject-cta-arrow" aria-hidden="true">→</span>
                      </div>
                    </button>
                  );
                });
              })()}
            </div>
          </>
        )}
      </div>
      {footerNode}
    </section>
  );
}

export function ParentPage({
  student = null,
  subscription = null,
  examHistory = [],
  dashboardAnalytics = null,
  onOpenPlans,
  onOpenPerformance,
  onLogin,
  footerNode = null
}) {
  const checklist = [
    'Review answers together after each timed test rather than only looking at raw marks.',
    'Encourage using Practice Incorrect Questions once a week to turn weak chapters into strengths.',
    'Keep session lengths calm (15–25 minutes on weekdays) so curiosity stays high.',
    'Download Result PDFs at the end of each month to track steady growth.'
  ];

  return (
    <section className="portal-subpage parent-subpage">
      <div className="portal-page-hero parent-hero-card">
        <div className="portal-page-badge"><NavIcon name="parent" size={16} /><span>PARENT CORNER</span></div>
        <h1>Clear visibility into your child&apos;s Olympiad growth</h1>
        <p>OlympIQ is designed for young learners: supportive performance feedback, server-verified scoring, zero ads, and no surprise auto-renewals.</p>
        <div className="portal-page-actions">
          {student ? (
            <button type="button" className="next-step-cta" onClick={onOpenPerformance}>View Performance Report</button>
          ) : (
            <button type="button" className="next-step-cta" onClick={onLogin}>Student / Parent Sign In</button>
          )}
          <button type="button" className="prep-continue-btn" onClick={onOpenPlans}>Explore Membership Plans</button>
        </div>
      </div>

      {student && (
        <div className="sof-detail-card parent-snapshot-card">
          <span className="eyebrow">LIVE STUDENT SNAPSHOT · {student.name?.toUpperCase()}</span>
          <h2>Progress Overview</h2>
          <div className="sof-specs-grid">
            <div className="sof-spec-box parent-kpi-box tone-blue">
              <span className="parent-kpi-icon"><NavIcon name="mock" size={16} /></span>
              <span>Total Exam Attempts</span>
              <strong>{examHistory.length}</strong>
            </div>
            <div className="sof-spec-box parent-kpi-box tone-teal">
              <span className="parent-kpi-icon"><NavIcon name="performance" size={16} /></span>
              <span>Cumulative Accuracy</span>
              <strong>{dashboardAnalytics ? `${dashboardAnalytics.accuracy}%` : 'Take 1 test'}</strong>
            </div>
            <div className="sof-spec-box parent-kpi-box tone-amber">
              <span className="parent-kpi-icon"><NavIcon name="plans" size={16} /></span>
              <span>Membership Tier</span>
              <strong>{subscription?.isPremium ? `${subscription.planName || 'Premium'}` : 'Free Plan'}</strong>
            </div>
          </div>
        </div>
      )}

      <div className="portal-feature-grid">
        <article className="portal-feature-card parent-feature-card tone-teal">
          <span className="mode-icon-circle"><NavIcon name="shield" size={20} /></span>
          <h3>Safe &amp; Transparent Billing</h3>
          <p>Server-verified payments with manual extension only—never unexpected recurring charges on a child&apos;s account.</p>
        </article>
        <article className="portal-feature-card parent-feature-card tone-purple">
          <span className="mode-icon-circle"><NavIcon name="performance" size={20} /></span>
          <h3>Weekly Parent Habits</h3>
          <ul className="parent-checklist">
            {checklist.map(item => <li key={item}>{item}</li>)}
          </ul>
        </article>
      </div>
      {footerNode}
    </section>
  );
}

export function PerformancePage({
  student = null,
  selectedClass,
  subjects = [],
  subjectPoints = [],
  examHistory = [],
  onLogin,
  onOpenGuest,
  onOpenPractice,
  footerNode = null,
  children
}) {
  if (student) {
    return (
      <section className="portal-subpage performance-subpage">
        <div className="portal-page-hero performance-hero-card">
          <div className="portal-page-badge"><NavIcon name="performance" size={16} /><span>PERFORMANCE &amp; ANALYTICS</span></div>
          <h1>{student.name?.split(' ')[0]}&apos;s Class {selectedClass} Performance</h1>
          <p>Review cumulative points, subject accuracy, exam speed, and every saved test attempt.</p>
          <div className="portal-page-actions">
            <button type="button" className="next-step-cta" onClick={onOpenPractice}>
              <NavIcon name="practice" size={15} />
              <span>Practice More Tests</span>
            </button>
          </div>
        </div>
        {children}
        {footerNode}
      </section>
    );
  }

  return (
    <section className="portal-subpage performance-subpage">
      <div className="portal-page-hero performance-hero-card">
        <div className="portal-page-badge"><NavIcon name="performance" size={16} /><span>PERFORMANCE ANALYTICS</span></div>
        <h1>See exactly where every mark goes</h1>
        <p>Sign in to save every Olympiad attempt persistently, or take a quick guest test to preview instant Accuracy, Answer Review, and Result PDF reports.</p>
        <div className="portal-page-actions">
          <button type="button" className="next-step-cta" onClick={onLogin}>
            <NavIcon name="shield" size={15} />
            <span>Sign In to View Your Stats</span>
          </button>
          <button type="button" className="prep-continue-btn" onClick={onOpenGuest}>
            <NavIcon name="bolt" size={15} />
            <span>Take a Free Guest Exam →</span>
          </button>
        </div>
      </div>

      <div className="portal-feature-grid">
        <article className="portal-feature-card performance-feature-card tone-blue">
          <span className="mode-icon-circle"><NavIcon name="performance" size={20} /></span>
          <h3>Accuracy &amp; Speed Tracking</h3>
          <p>Every submitted exam automatically calculates percentage, accuracy rate, attempted vs unattempted counts, and average seconds per question.</p>
        </article>
        <article className="portal-feature-card performance-feature-card tone-orange">
          <span className="mode-icon-circle"><NavIcon name="topic" size={20} /></span>
          <h3>Subject &amp; Chapter Mastery</h3>
          <p>Spot strong subjects and focus chapters right after submission using visual progress bars—never guesswork.</p>
        </article>
        <article className="portal-feature-card performance-feature-card tone-purple">
          <span className="mode-icon-circle"><NavIcon name="pyq" size={20} /></span>
          <h3>Persistent Exam History &amp; PDFs</h3>
          <p>Every test attempt is saved separately so retakes never overwrite past scores, with mobile-ready PDF report exports.</p>
        </article>
      </div>

      {subjects.length > 0 && (
        <div className="portal-info-strip">
          <div className="portal-info-strip-lead">
            <span className="mode-icon-circle perf-strip-icon"><NavIcon name="mock" size={20} /></span>
            <div>
              <strong>{subjects.length} Active Mock Tests Ready in Class {selectedClass}</strong>
              <p>Each completed attempt records question-by-question feedback and instant practice drills for missed questions.</p>
            </div>
          </div>
          <button type="button" className="prep-continue-btn" onClick={onOpenPractice}>
            <NavIcon name="practice" size={14} />
            <span>Browse Class {selectedClass} Tests</span>
          </button>
        </div>
      )}
      {footerNode}
    </section>
  );
}

export function PortalFooter({
  embedded = false,
  onNavigate,
  onOpenAdmin,
  onOpenAdminSubscriptions,
  onOpenAdminPortal
}) {
  const [canInstallApp, promptInstallApp, isStandaloneApp] = usePwaInstall();
  const exploreLinks = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'sof-guide', label: 'SOF Guide' },
    { id: 'prep-guide', label: 'Prep Guide' },
    { id: 'practice-hub', label: 'Practice' }
  ];

  const prepLinks = [
    { id: 'topic-practice', label: 'Topic Practice' },
    { id: 'mock-test', label: 'Mock Tests' },
    { id: 'previous-year', label: 'Previous Year Papers' },
    { id: 'sof-guide', label: 'Exam Pattern & Syllabus' },
    { id: 'prep-guide', label: 'Interactive Audio Lessons' }
  ];

  return (
    <footer className={`portal-footer${embedded ? ' is-embedded' : ''}`} aria-label="Site footer">
      <div className="portal-footer-grid">
        <div className="portal-footer-brand">
          <div className="portal-footer-brand-top">
            <img src={olympIqLogo} alt="OlympIQ" />
            <div>
              <strong>OlympIQ</strong>
              <span>Practise. Understand. Improve.</span>
            </div>
          </div>
          <p>Guided SOF Olympiad preparation across Classes 1–12 with interactive chapter lessons, mock tests, and clear explanations.</p>
          <div className="portal-footer-chips">
            <span>Classes 1–12</span>
            <span>IMO</span>
            <span>NSO</span>
            <span>IEO</span>
            <span>IGKO</span>
          </div>
        </div>

        <div className="portal-footer-col">
          <h4>EXPLORE</h4>
          <ul>
            {exploreLinks.map(link => (
              <li key={link.id}>
                <button type="button" onClick={() => onNavigate?.(link.id)}>
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="portal-footer-col">
          <h4>PREPARATION</h4>
          <ul>
            {prepLinks.map(link => (
              <li key={link.label}>
                <button type="button" onClick={() => onNavigate?.(link.id)}>
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="portal-footer-col portal-footer-contact">
          <h4>CONTACT &amp; SUPPORT</h4>
          <a className="portal-footer-contact-row" href="tel:+918017990717" aria-label="Call +91 80179 90717">
            <span className="portal-footer-ico"><NavIcon name="phone" size={14} /></span>
            <span>+91 80179 90717</span>
          </a>
          <a className="portal-footer-contact-row" href="mailto:rhl.pradhan@gmail.com" aria-label="Email rhl.pradhan@gmail.com">
            <span className="portal-footer-ico"><NavIcon name="mail" size={14} /></span>
            <span>Email: rhl.pradhan@gmail.com</span>
          </a>
          <button type="button" className="portal-footer-pill-note" onClick={() => onNavigate?.('parent')}>
            Parent &amp; Student Friendly · Guided SOF Practice Hub
          </button>
        </div>
      </div>

      <div className="portal-footer-bottom">
        <div className="portal-footer-bottom-lead">
          <span>© 2026 OlympIQ. All rights reserved.</span>
          {!isStandaloneApp && (
            <button
              type="button"
              className={`portal-footer-install-btn portal-footer-mobile-install${canInstallApp ? '' : ' mobile-only-install'}`}
              onClick={promptInstallApp}
            >
              <NavIcon name="download" size={13} />
              <span>Install Mobile App</span>
            </button>
          )}
        </div>
        <div className="portal-footer-bottom-links">
          {onOpenAdminPortal && <button type="button" className="footer-admin-link" onClick={onOpenAdminPortal}>Admin Console</button>}
          {onOpenAdmin && <button type="button" className="footer-admin-link" onClick={onOpenAdmin}>Admin Settings</button>}
          {onOpenAdminSubscriptions && <button type="button" className="footer-admin-link" onClick={onOpenAdminSubscriptions}>Admin Subscriptions</button>}
          <span className="portal-footer-note">SOF Olympiad Practice Platform · Classes 1–12 Active</span>
        </div>
      </div>
    </footer>
  );
}
