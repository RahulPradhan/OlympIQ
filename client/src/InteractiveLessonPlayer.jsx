import { useEffect, useRef, useState } from 'react';
import olympIqLogo from './assets/logo.png';
import { buildChapterLesson } from './lessonContent.js';

function playSubtleChime(type = 'step') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (type === 'correct') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    } else if (type === 'wrong') {
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    } else {
      osc.frequency.setValueAtTime(620, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
    setTimeout(() => ctx.close().catch(() => {}), 380);
  } catch {}
}

function StageVisual({ visualType, scene, keyFormula }) {
  const data = scene?.visualData || {};
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [scene?.imageUrl]);

  const validImageUrl = !imgError && typeof scene?.imageUrl === 'string' && scene.imageUrl.trim()
    ? scene.imageUrl.trim()
    : '';

  if (scene?.quiz) {
    return (
      <div className="lesson-visual-panel is-quiz-intro">
        {validImageUrl && (
          <div className="lesson-stage-thumb-wrap lesson-svg-pop">
            <img src={validImageUrl} alt={scene.title || 'Lesson illustration'} onError={() => setImgError(true)} />
          </div>
        )}
        <div className="lesson-badge-chip">INTERACTIVE CHECK</div>
        <p className="lesson-visual-hint">Click the correct option on the stage to test your understanding before moving on!</p>
      </div>
    );
  }

  let diagramNode = null;

  if (visualType === 'place-value' && Array.isArray(data.digits)) {
    diagramNode = (
      <svg className="lesson-svg-stage" viewBox="0 0 380 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="8" y="8" width="364" height="169" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(94,234,212,0.28)" />
        {data.digits.map((digit, i) => {
          const x = 26 + i * 86;
          const active = i === data.highlightIdx;
          return (
            <g key={i} className={`lesson-svg-pop delay-${i}`}>
              <rect
                x={x}
                y="34"
                width="70"
                height="86"
                rx="14"
                fill={active ? 'rgba(245, 158, 11, 0.25)' : 'rgba(20, 184, 166, 0.16)'}
                stroke={active ? '#FBBF24' : '#5EEAD4'}
                strokeWidth={active ? '2.4' : '1.4'}
              />
              <text x={x + 35} y="82" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="Manrope, sans-serif">
                {digit}
              </text>
              <text x={x + 35} y="144" textAnchor="middle" fill={active ? '#FDE68A' : '#99F6E4'} fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
                {(data.labels || [])[i] || ''}
              </text>
            </g>
          );
        })}
      </svg>
    );
  } else if (visualType === 'fractions' && data.denominator) {
    const total = Math.max(2, Number(data.denominator) || 4);
    const num = Math.min(total, Math.max(1, Number(data.numerator) || 1));
    diagramNode = (
      <svg className="lesson-svg-stage" viewBox="0 0 380 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="8" y="8" width="364" height="169" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(94,234,212,0.28)" />
        {Array.from({ length: total }, (_, idx) => {
          const barW = Math.floor(300 / total) - 6;
          const x = 40 + idx * (barW + 6);
          const filled = idx < num;
          return (
            <rect
              key={idx}
              x={x}
              y="48"
              width={barW}
              height="68"
              rx="10"
              className={`lesson-svg-pop delay-${idx % 4}`}
              fill={filled ? '#14B8A6' : 'rgba(255,255,255,0.1)'}
              stroke={filled ? '#5EEAD4' : 'rgba(148,163,184,0.4)'}
              strokeWidth="1.8"
            />
          );
        })}
        <text x="190" y="148" textAnchor="middle" fill="#FDE68A" fontSize="16" fontWeight="800" fontFamily="Manrope, sans-serif">
          {data.label || `${num} / ${total}`}
        </text>
      </svg>
    );
  } else if (visualType === 'geometry' && data.l) {
    diagramNode = (
      <svg className="lesson-svg-stage" viewBox="0 0 380 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="8" y="8" width="364" height="169" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(94,234,212,0.28)" />
        <rect x="95" y="36" width={data.shape === 'square' ? 110 : 190} height="92" rx="8" fill="rgba(20,184,166,0.22)" stroke="#FBBF24" strokeWidth="2.5" strokeDasharray="6 4" className="lesson-svg-draw" />
        <rect x="95" y="114" width="14" height="14" stroke="#5EEAD4" strokeWidth="1.5" fill="none" />
        <text x="190" y="27" textAnchor="middle" fill="#99F6E4" fontSize="12" fontWeight="700">Length = {data.l}</text>
        <text x="314" y="86" textAnchor="middle" fill="#99F6E4" fontSize="12" fontWeight="700">B = {data.b}</text>
        <text x="190" y="156" textAnchor="middle" fill="#FDE68A" fontSize="13.5" fontWeight="800">{data.label}</text>
      </svg>
    );
  } else if (visualType === 'data' && Array.isArray(data.bars)) {
    const maxV = Math.max(1, ...data.bars.map(b => b.val));
    diagramNode = (
      <svg className="lesson-svg-stage" viewBox="0 0 380 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="8" y="8" width="364" height="169" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(94,234,212,0.28)" />
        {data.bars.map((bar, idx) => {
          const h = Math.round((bar.val / maxV) * 86);
          const x = 52 + idx * 78;
          const y = 132 - h;
          return (
            <g key={bar.label} className={`lesson-svg-pop delay-${idx}`}>
              <rect x={x} y={y} width="44" height={h} rx="8" fill={['#38BDF8', '#2DD4BF', '#FBBF24', '#A78BFA'][idx % 4]} />
              <text x={x + 22} y={y - 6} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">{bar.val}</text>
              <text x={x + 22} y="149" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontWeight="700">{bar.label}</text>
            </g>
          );
        })}
        <text x="190" y="168" textAnchor="middle" fill="#FDE68A" fontSize="11" fontWeight="700">{data.key}</text>
      </svg>
    );
  } else if (visualType === 'logic' && Array.isArray(data.seq)) {
    diagramNode = (
      <svg className="lesson-svg-stage" viewBox="0 0 380 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="8" y="8" width="364" height="169" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(94,234,212,0.28)" />
        {data.seq.map((token, idx) => {
          const x = 22 + idx * 69;
          const isLast = idx === data.seq.length - 1;
          return (
            <g key={idx} className={`lesson-svg-pop delay-${idx % 4}`}>
              <rect x={x} y="54" width="58" height="54" rx="12" fill={isLast ? 'rgba(245,158,11,0.28)' : 'rgba(56,189,248,0.18)'} stroke={isLast ? '#FBBF24' : '#7DD3FC'} strokeWidth="1.8" />
              <text x={x + 29} y="86" textAnchor="middle" fill="#FFFFFF" fontSize="12.5" fontWeight="800">{token}</text>
            </g>
          );
        })}
        <text x="190" y="142" textAnchor="middle" fill="#99F6E4" fontSize="13" fontWeight="700">{data.rule}</text>
      </svg>
    );
  } else if (data.left || data.billA || data.scaleLabel) {
    const items = [
      data.left || data.billA || data.scaleLabel,
      data.splitA || data.billB || data.valueLabel,
      data.result || data.change || data.clockTime
    ].filter(Boolean);
    diagramNode = (
      <svg className="lesson-svg-stage" viewBox="0 0 380 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="8" y="8" width="364" height="169" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(94,234,212,0.28)" />
        {items.map((txt, idx) => {
          const y = 26 + idx * 46;
          const highlight = idx === items.length - 1;
          return (
            <g key={idx} className={`lesson-svg-pop delay-${idx}`}>
              <rect x="34" y={y} width="312" height="36" rx="10" fill={highlight ? 'rgba(245,158,11,0.24)' : 'rgba(20,184,166,0.16)'} stroke={highlight ? '#FBBF24' : '#5EEAD4'} strokeWidth="1.5" />
              <text x="190" y={y + 22} textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800" fontFamily="Manrope, sans-serif">{txt}</text>
            </g>
          );
        })}
      </svg>
    );
  }

  if (validImageUrl && diagramNode) {
    return (
      <div className="lesson-visual-stack">
        <div className="lesson-stage-image-card is-compact lesson-svg-pop">
          <img src={validImageUrl} alt={scene.title || 'Lesson illustration'} onError={() => setImgError(true)} />
        </div>
        {diagramNode}
      </div>
    );
  }

  if (validImageUrl) {
    return (
      <div className="lesson-visual-stack">
        <div className="lesson-stage-image-card lesson-svg-pop">
          <img src={validImageUrl} alt={scene.title || 'Lesson illustration'} onError={() => setImgError(true)} />
        </div>
        {keyFormula && (
          <div className="lesson-formula-pill">
            <span>KEY RULE</span>
            <strong>{keyFormula}</strong>
          </div>
        )}
      </div>
    );
  }

  if (diagramNode) return diagramNode;

  return (
    <div className="lesson-formula-card lesson-svg-pop">
      <span className="lesson-badge-chip">KEY FORMULA &amp; TAKEAWAY</span>
      <strong>{keyFormula}</strong>
    </div>
  );
}

export function InteractiveLessonPlayer({
  classNumber = 5,
  subject = 'Mathematics',
  chapter = 'Number Sense',
  customLessons = [],
  onSceneCompleted,
  onCompletedChapter
}) {
  const lesson = buildChapterLesson({ classNumber, subject, chapter, customLessons });
  const scenes = lesson.scenes || [];

  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechRate, setSpeechRate] = useState(1);
  const [quizChoice, setQuizChoice] = useState(null);
  const timerRef = useRef(null);

  const currentScene = scenes[sceneIdx] || scenes[0];
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  function stopAudioAndTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (speechSupported) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    setIsSpeaking(false);
  }

  useEffect(() => {
    setSceneIdx(0);
    setQuizChoice(null);
    setIsPlaying(false);
    stopAudioAndTimer();
    return () => stopAudioAndTimer();
  }, [classNumber, subject, chapter]);

  useEffect(() => {
    if (sceneIdx === scenes.length - 1) {
      onCompletedChapter?.(chapter);
    }
    onSceneCompleted?.(sceneIdx);
  }, [sceneIdx]);

  useEffect(() => {
    stopAudioAndTimer();
    if (!isPlaying || !currentScene) return;

    const advanceNext = () => {
      if (currentScene.quiz && quizChoice === null) {
        setIsPlaying(false);
        return;
      }
      if (sceneIdx < scenes.length - 1) {
        playSubtleChime('step');
        setQuizChoice(null);
        setSceneIdx(idx => idx + 1);
      } else {
        playSubtleChime('correct');
        setIsPlaying(false);
      }
    };

    if (voiceEnabled && speechSupported) {
      try {
        const utter = new SpeechSynthesisUtterance(currentScene.narration);
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find(v => /en-(IN|GB|US)/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
        if (preferred) utter.voice = preferred;
        utter.lang = preferred?.lang || 'en-IN';
        utter.rate = speechRate;
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => {
          setIsSpeaking(false);
          timerRef.current = setTimeout(advanceNext, 1100);
        };
        utter.onerror = () => {
          setIsSpeaking(false);
          timerRef.current = setTimeout(advanceNext, 5500);
        };
        window.speechSynthesis.speak(utter);
        return () => stopAudioAndTimer();
      } catch {
        setIsSpeaking(false);
      }
    }

    timerRef.current = setTimeout(advanceNext, Math.round(6200 / speechRate));
    return () => stopAudioAndTimer();
  }, [isPlaying, sceneIdx, voiceEnabled, speechRate]);

  function goToScene(nextIdx) {
    stopAudioAndTimer();
    setQuizChoice(null);
    setSceneIdx(Math.max(0, Math.min(scenes.length - 1, nextIdx)));
  }

  function speakCurrentOnce() {
    if (!currentScene) return;
    stopAudioAndTimer();
    if (!voiceEnabled) setVoiceEnabled(true);
    setIsPlaying(true);
  }

  function handleQuizAnswer(optIdx) {
    if (!currentScene?.quiz) return;
    setQuizChoice(optIdx);
    const isCorrect = optIdx === currentScene.quiz.correctIndex;
    playSubtleChime(isCorrect ? 'correct' : 'wrong');
    if (voiceEnabled && speechSupported) {
      try {
        window.speechSynthesis.cancel();
        const msg = isCorrect
          ? `Well done! ${currentScene.quiz.feedback}`
          : `Good try! ${currentScene.quiz.feedback}`;
        const u = new SpeechSynthesisUtterance(msg);
        u.rate = speechRate;
        u.onstart = () => setIsSpeaking(true);
        u.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(u);
      } catch {}
    }
  }

  const progressPct = Math.round(((sceneIdx + 1) / Math.max(1, scenes.length)) * 100);

  return (
    <div className="lesson-theater">
      <div className="lesson-stage">
        <div className="lesson-stage-topbar">
          <div className="lesson-stage-brand">
            <img src={olympIqLogo} alt="OlympIQ" />
            <div>
              <strong>{lesson.title}</strong>
              <small>{lesson.subtitle}</small>
            </div>
          </div>

          <div className="lesson-audio-toolbar">
            <button
              type="button"
              className={`lesson-audio-chip ${voiceEnabled ? 'is-on' : ''}`}
              onClick={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                if (!next && speechSupported) {
                  try { window.speechSynthesis.cancel(); } catch {}
                  setIsSpeaking(false);
                }
              }}
              title={voiceEnabled ? 'Mute voice narration' : 'Enable voice narration'}
            >
              <span>{voiceEnabled ? '🔊 Audio ON' : '🔇 Muted'}</span>
              {isSpeaking && (
                <span className="lesson-eq" aria-hidden="true">
                  <i /><i /><i />
                </span>
              )}
            </button>

            <button
              type="button"
              className="lesson-speed-btn"
              onClick={() => setSpeechRate(r => (r === 1 ? 1.2 : r === 1.2 ? 0.85 : 1))}
              title="Change narration speed"
            >
              {speechRate}x
            </button>
          </div>
        </div>

        <div className="lesson-stage-body" key={`${lesson.title}-${sceneIdx}`}>
          <div className="lesson-stage-text">
            <div className="lesson-scene-pill">
              STEP {sceneIdx + 1} / {scenes.length} · {currentScene.tag.toUpperCase()}
            </div>
            <h2>{currentScene.title}</h2>
            <p className="lesson-caption-box">{currentScene.caption}</p>

            {Array.isArray(currentScene.bullets) && (
              <ul className="lesson-bullets">
                {currentScene.bullets.map((b, i) => (
                  <li key={i} className={`lesson-svg-pop delay-${i % 4}`}>{b}</li>
                ))}
              </ul>
            )}

            {currentScene.quiz && (
              <div className="lesson-quiz-box">
                <strong>{currentScene.quiz.question}</strong>
                <div className="lesson-quiz-options">
                  {currentScene.quiz.options.map((opt, idx) => {
                    const picked = quizChoice === idx;
                    const isRight = idx === currentScene.quiz.correctIndex;
                    const stateClass = quizChoice === null
                      ? ''
                      : isRight
                        ? 'is-correct'
                        : picked
                          ? 'is-wrong'
                          : '';
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`lesson-quiz-opt ${stateClass}`}
                        onClick={() => handleQuizAnswer(idx)}
                      >
                        <span>{['A', 'B', 'C', 'D'][idx]}</span>
                        <b>{opt}</b>
                      </button>
                    );
                  })}
                </div>
                {quizChoice !== null && (
                  <div className={`lesson-quiz-feedback ${quizChoice === currentScene.quiz.correctIndex ? 'ok' : 'try'}`}>
                    {quizChoice === currentScene.quiz.correctIndex ? '✓ ' : '💡 '}
                    {currentScene.quiz.feedback}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lesson-stage-visual">
            <StageVisual
              visualType={lesson.visualType}
              scene={currentScene}
              keyFormula={lesson.keyFormula}
            />
          </div>
        </div>

        <div className="lesson-subtitle-bar">
          <span className="lesson-subtitle-tag">{isSpeaking ? 'Speaking' : 'Transcript'}</span>
          <p>{currentScene.narration}</p>
        </div>

        <div className="lesson-timeline">
          <div className="lesson-progress-track">
            <span style={{ width: `${progressPct}%` }} />
          </div>

          <div className="lesson-step-tabs">
            {scenes.map((sc, idx) => (
              <button
                key={sc.tag}
                type="button"
                className={`lesson-step-tab ${idx === sceneIdx ? 'is-active' : idx < sceneIdx ? 'is-visited' : ''}`}
                onClick={() => goToScene(idx)}
              >
                {idx + 1}. {sc.tag}
              </button>
            ))}
          </div>

          <div className="lesson-transport">
            <button type="button" className="portal-outline-btn" disabled={sceneIdx === 0} onClick={() => goToScene(sceneIdx - 1)}>
              ← Prev Step
            </button>
            <div className="lesson-transport-center">
              <button
                type="button"
                className="next-step-cta"
                onClick={() => setIsPlaying(p => !p)}
              >
                {isPlaying ? '❚❚ Pause Lesson' : '▶ Play With Audio'}
              </button>
              {!isPlaying && (
                <button type="button" className="portal-outline-btn" onClick={speakCurrentOnce}>
                  ↻ Replay Scene
                </button>
              )}
            </div>
            <button type="button" className="prep-continue-btn" disabled={sceneIdx === scenes.length - 1} onClick={() => goToScene(sceneIdx + 1)}>
              Next Step →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
