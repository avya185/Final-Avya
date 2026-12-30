import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Loader2,
  Maximize,
  ShieldCheck,
  X,
} from 'lucide-react';

export interface V2QuizQuestion {
  id: string;
  week: number;
  kind: 'mcq' | 'numerical';
  marks: number;
  topic: string;
  prompt: string;
  options?: string[];
  unit?: string;
}

export interface V2QuizItem {
  week: number;
  title: string;
  topicTitle: string;
  mcqCount: number;
  numericalCount: number;
  totalQuestions: number;
  totalMarks: number;
  durationMinutes: number;
  passingScore: number;
  requireCamera: boolean;
  requireFullscreen: boolean;
  attemptsCount: number;
  bestScorePct: number | null;
  passed: boolean;
  activeAttempt: any | null;
}

interface BreakdownItem {
  id: string;
  kind: 'mcq' | 'numerical';
  correct: boolean;
  awarded: number;
  maxMarks: number;
  correctIndex?: number;
  correctValue?: number;
  tolerance?: number;
  unit?: string;
  explanation: string;
}

export default function ProctoredQuizModal({
  quiz,
  onClose,
  onUpdated,
}: {
  quiz: V2QuizItem | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [attempt, setAttempt] = useState<any | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [consent, setConsent] = useState(false);
  const [cameraOk, setCameraOk] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [remainingSec, setRemainingSec] = useState(0);
  const [incidents, setIncidents] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ attempt: any; breakdown: BreakdownItem[] } | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const saveDebounceRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOk(false);
  }, []);

  useEffect(() => {
    if (!quiz) return;
    setError(null);
    setResult(null);
    setCurrentIdx(0);
    setConsent(false);
    setCameraError(null);
    setIsFullscreen(Boolean(document.fullscreenElement));
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
    if (quiz.activeAttempt) {
      setAttempt(quiz.activeAttempt);
      setAnswers(quiz.activeAttempt.answers || {});
      setIncidents(quiz.activeAttempt.incidentsCount || 0);
    } else {
      setAttempt(null);
      setAnswers({});
      setIncidents(0);
    }
    return () => {
      if (saveDebounceRef.current) window.clearTimeout(saveDebounceRef.current);
      stopCamera();
    };
  }, [quiz, stopCamera]);

  const handleCloseQuiz = () => {
    if (attempt?.id && attempt.status === 'in_progress') {
      try {
        const blob = new Blob([JSON.stringify({ answers: answersRef.current })], {
          type: 'application/json',
        });
        navigator.sendBeacon?.(`/api/lms/v2/quizzes/attempts/${attempt.id}/save`, blob);
      } catch {}
    }
    stopCamera();
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    onClose();
  };

  const updateQuizAnswer = (qId: string, value: string | number) => {
    setAnswers((prev) => {
      const next = { ...prev, [qId]: value };
      if (attempt?.id && attempt.status === 'in_progress') {
        if (saveDebounceRef.current) window.clearTimeout(saveDebounceRef.current);
        saveDebounceRef.current = window.setTimeout(async () => {
          setSaveState('saving');
          try {
            const res = await fetch(`/api/lms/v2/quizzes/attempts/${attempt.id}/save`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ answers: next }),
            });
            setSaveState(res.ok ? 'saved' : 'offline');
          } catch {
            setSaveState('offline');
          }
        }, 800);
      }
      return next;
    });
  };

  const requestCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOk(true);
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          setCameraOk(false);
          if (attempt?.id) {
            void logEvent(attempt.id, 'camera_disconnected', 'Webcam stream interrupted during quiz.');
          }
        };
      }
    } catch {
      setCameraError('Camera access denied or unavailable. HTTPS or localhost permission is required.');
      setCameraOk(false);
    }
  };

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  });

  const logEvent = useCallback(async (attemptId: string, eventType: string, detail: string) => {
    setIncidents((n) => n + 1);
    try {
      await fetch(`/api/lms/v2/quizzes/attempts/${attemptId}/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ eventType, detail }),
      });
    } catch {
      // Best-effort offline log
    }
  }, []);

  const handleSubmit = useCallback(
    async (auto = false) => {
      if (!attempt) return;
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/lms/v2/quizzes/attempts/${attempt.id}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ answers: answersRef.current }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data?.error || 'Could not submit quiz.');
          return;
        }
        setResult({ attempt: data.attempt, breakdown: data.breakdown || [] });
        setAttempt(null);
        stopCamera();
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        onUpdated();
      } catch {
        setError(auto ? 'Timer ended while offline. Reconnect to sync your final submission.' : 'Network error submitting quiz.');
      } finally {
        setBusy(false);
      }
    },
    [attempt, onUpdated, stopCamera]
  );

  // Server-authoritative countdown timer
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(attempt.deadlineAt).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0) void handleSubmit(true);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [attempt, handleSubmit]);

  // Autosave every 15s
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return;
    const id = window.setInterval(async () => {
      setSaveState('saving');
      try {
        const res = await fetch(`/api/lms/v2/quizzes/attempts/${attempt.id}/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ answers: answersRef.current }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data.expired) {
            setResult({ attempt: data.attempt, breakdown: data.breakdown || [] });
            setAttempt(null);
            stopCamera();
            onUpdated();
          } else {
            setSaveState('saved');
          }
        } else {
          setSaveState('offline');
        }
      } catch {
        setSaveState('offline');
      }
    }, 15000);
    return () => window.clearInterval(id);
  }, [attempt, onUpdated, stopCamera]);

  // Tab visibility, focus, fullscreen & save-on-leave monitoring
  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    if (!attempt || attempt.status !== 'in_progress') {
      return () => document.removeEventListener('fullscreenchange', syncFs);
    }
    const onVis = () => {
      if (document.hidden) void logEvent(attempt.id, 'tab_switch', 'Browser tab hidden during quiz.');
    };
    const onBlur = () => {
      void logEvent(attempt.id, 'focus_lost', 'Browser window lost focus during quiz.');
    };
    const onFs = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs) void logEvent(attempt.id, 'fullscreen_exit', 'Exited fullscreen mode.');
    };
    const onPageHide = () => {
      try {
        const blob = new Blob([JSON.stringify({ answers: answersRef.current })], {
          type: 'application/json',
        });
        navigator.sendBeacon?.(`/api/lms/v2/quizzes/attempts/${attempt.id}/save`, blob);
      } catch {}
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFs);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [attempt, logEvent]);

  if (!quiz || typeof document === 'undefined') return null;

  const formatClock = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStart = async () => {
    setError(null);
    if (!consent) {
      setError('Please confirm the academic integrity declaration before starting.');
      return;
    }
    if (quiz.requireCamera && !cameraOk) {
      setError('Camera verification is required for this quiz. Enable camera access first.');
      return;
    }
    setBusy(true);
    try {
      if (quiz.requireFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.().catch(() => {});
      }
      const res = await fetch(`/api/lms/v2/quizzes/${quiz.week}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ cameraConsent: consent }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not start quiz.');
        return;
      }
      setAttempt(data.attempt);
      setAnswers(data.attempt?.answers || {});
      setCurrentIdx(0);
    } catch {
      setError('Network error starting quiz.');
    } finally {
      setBusy(false);
    }
  };

  const questions: V2QuizQuestion[] = attempt?.questions || [];
  const activeQ = questions[currentIdx];
  const answeredCount = questions.filter((q) => answers[q.id] !== undefined && String(answers[q.id]).trim() !== '').length;

  return createPortal(
    <div
      className="mvx-fullscreen-exam fixed inset-0 z-[130] flex h-[100dvh] w-screen flex-col overflow-hidden bg-white text-[#100820] dark:bg-[#100820] dark:text-white"
      role="dialog"
      aria-modal="true"
      aria-label={quiz.title}
    >
      {/* Top Full-Width Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd8ec] bg-[#100820] px-4 sm:px-6 py-2.5 text-white dark:border-[#2c2044] shrink-0">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#c878f8]">
            Week {quiz.week} Weekly Quiz · {quiz.mcqCount} MCQ + {quiz.numericalCount} Numerical · Full-Screen
          </p>
          <h2 className="truncate text-sm sm:text-base font-black text-white">
            {quiz.topicTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {attempt && (
            <>
              <span className="hidden sm:inline-flex items-center rounded-full border border-[#2c2044] bg-[#181028] px-2.5 py-1 text-[10.5px] font-bold text-[#b8b8b8]">
                {saveState === 'saving' ? 'Saving...' : saveState === 'offline' ? 'Offline (pending)' : 'Autosave ON'}
              </span>
              {incidents > 0 && (
                <span className="rounded-full bg-[#2c2044] px-2.5 py-1 text-[10.5px] font-bold text-[#e9d5ff] tabular-nums">
                  Events: {incidents}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-[#582090] px-3 py-1 text-xs font-black text-white tabular-nums">
                <Clock size={13} />
                {formatClock(remainingSec)}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSubmit(false)}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
              >
                Submit
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleCloseQuiz}
            aria-label={attempt ? 'Save and exit quiz' : 'Exit full-screen quiz'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2c2044] bg-[#181028] text-white cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      {attempt && !result ? (
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
          {/* Question Stage — clean flat canvas (zero nested cards) */}
          <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
              <div className="mx-auto max-w-3xl space-y-5">
                {error && (
                  <div role="alert" className="flex items-start gap-2 border-l-2 border-rose-600 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {activeQ && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#2c2044] pb-3 text-xs">
                      <span className="font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                        Q{currentIdx + 1} of {questions.length} · {activeQ.kind === 'mcq' ? 'Multiple Choice' : 'Numerical Answer'} · {activeQ.topic}
                      </span>
                      <span className="font-bold tabular-nums text-slate-600 dark:text-[#b8b8b8]">
                        {activeQ.marks} marks
                      </span>
                    </div>

                    <p className="text-base sm:text-lg font-bold text-[#100820] dark:text-white leading-relaxed">
                      {activeQ.prompt}
                    </p>

                    {activeQ.kind === 'mcq' && activeQ.options ? (
                      <div className="space-y-2.5">
                        {activeQ.options.map((opt, idx) => {
                          const picked = answers[activeQ.id] === idx;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => updateQuizAnswer(activeQ.id, idx)}
                              className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-xs sm:text-sm transition cursor-pointer ${
                                picked
                                  ? 'border-[#582090] bg-[#f2ebf8] font-bold text-[#100820] dark:border-[#c878f8] dark:bg-[#181028] dark:text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#582090] dark:border-[#2c2044] dark:bg-[#100820] dark:text-slate-200'
                              }`}
                            >
                              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-black ${
                                picked
                                  ? 'border-[#582090] bg-[#582090] text-white dark:border-[#c878f8]'
                                  : 'border-slate-300 text-slate-500 dark:border-[#2c2044] dark:text-[#b8b8b8]'
                              }`}>
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span className="flex-1">{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-2 max-w-sm">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                          Numeric Answer {activeQ.unit ? `(${activeQ.unit})` : ''}
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={String(answers[activeQ.id] ?? '')}
                          onChange={(e) => updateQuizAnswer(activeQ.id, e.target.value)}
                          placeholder={`Enter numeric value${activeQ.unit ? ` in ${activeQ.unit}` : ''}`}
                          className="w-full rounded-lg border border-slate-300 dark:border-[#2c2044] bg-white dark:bg-[#181028] px-4 py-2.5 text-sm font-mono text-[#100820] dark:text-white"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <footer className="flex items-center justify-between gap-2 border-t border-[#dfd8ec] bg-[#f7f5fb] px-4 sm:px-8 py-3 dark:border-[#2c2044] dark:bg-[#181028] shrink-0">
              <button
                type="button"
                disabled={currentIdx <= 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-slate-300 dark:border-[#2c2044] px-4 py-2 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              {currentIdx + 1 < questions.length ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="rounded-lg bg-[#582090] px-5 py-2 text-xs font-black uppercase tracking-wider text-white cursor-pointer"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSubmit(false)}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-black uppercase tracking-wider text-white cursor-pointer disabled:opacity-60"
                >
                  Submit Quiz
                </button>
              )}
            </footer>
          </div>

          {/* Right Question Palette Rail */}
          <aside className="flex w-full lg:w-72 shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-[#dfd8ec] bg-[#f7f5fb] dark:border-[#2c2044] dark:bg-[#181028] overflow-y-auto">
            {cameraOk && (
              <div className="border-b border-[#dfd8ec] p-3.5 dark:border-[#2c2044]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ transform: 'scaleX(-1)' }}
                  className="aspect-[16/10] w-full rounded-lg border border-[#2c2044] object-cover bg-[#100820]"
                />
                <p className="mt-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 text-center">
                  Camera active · Not recorded
                </p>
              </div>
            )}

            <div className="p-4 space-y-3">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-[#b8b8b8]">
                Questions ({answeredCount}/{questions.length})
              </p>
              <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
                {questions.map((q, idx) => {
                  const done = answers[q.id] !== undefined && String(answers[q.id]).trim() !== '';
                  const active = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-8 rounded-md text-xs font-bold tabular-nums border cursor-pointer ${
                        active
                          ? 'border-[#582090] bg-[#582090] text-white'
                          : done
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white text-slate-700 dark:border-[#2c2044] dark:bg-[#100820] dark:text-[#b8b8b8]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSubmit(false)}
                className="w-full rounded-lg bg-[#582090] py-2.5 text-xs font-black uppercase tracking-wider text-white cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Submitting...' : 'Finish & Submit'}
              </button>
            </div>
          </aside>

          {quiz.requireFullscreen && !isFullscreen && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center bg-[#100820]/95 p-6 text-center text-white">
              <div className="max-w-sm space-y-4">
                <Maximize size={32} className="mx-auto text-[#c878f8]" />
                <h3 className="text-lg font-black">Fullscreen Required</h3>
                <p className="text-xs text-[#b8b8b8]">
                  Re-enter fullscreen to continue your Week {quiz.week} Quiz. Your responses remain saved.
                </p>
                <button
                  type="button"
                  onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})}
                  className="w-full rounded-lg bg-[#582090] py-2.5 text-xs font-black uppercase tracking-wider text-white cursor-pointer"
                >
                  Re-Enter Fullscreen
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-8">
          <div className="mx-auto max-w-3xl space-y-6">
            {error && (
              <div role="alert" className="flex items-start gap-2 border-l-2 border-rose-600 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {result ? (
              <div className="space-y-5">
                <div className={`border-l-4 p-4 ${result.attempt.passed ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35' : 'border-amber-500 bg-amber-50 dark:bg-amber-950/35'}`}>
                  <h3 className="text-lg font-black text-[#100820] dark:text-white flex items-center gap-2">
                    <CheckCircle2 size={20} className={result.attempt.passed ? 'text-emerald-600' : 'text-amber-600'} />
                    Score: {result.attempt.totalScore} / {result.attempt.totalMax} ({result.attempt.pct}%)
                  </h3>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">
                    MCQs: <strong>{result.attempt.mcqScore}</strong> · Numerical: <strong>{result.attempt.numericalScore}</strong> · Incidents logged: <strong>{result.attempt.incidentsCount}</strong>
                  </p>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-[#2c2044]">
                  {result.breakdown.map((b, i) => (
                    <div key={b.id} className="py-3.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#100820] dark:text-white">
                          Q{i + 1} · {b.kind === 'mcq' ? 'MCQ' : 'Numerical'}
                        </span>
                        <span className={`font-black tabular-nums ${b.correct ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
                          {b.awarded} / {b.maxMarks}
                        </span>
                      </div>
                      {b.kind === 'numerical' && (
                        <p className="text-slate-600 dark:text-[#b8b8b8]">
                          Expected: <strong>{b.correctValue} {b.unit || ''}</strong> (±{b.tolerance})
                        </p>
                      )}
                      <p className="text-slate-600 dark:text-[#b8b8b8]">{b.explanation}</p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCloseQuiz}
                  className="rounded-lg bg-[#582090] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white cursor-pointer"
                >
                  Return to Course
                </button>
              </div>
            ) : (
              /* Flat Preflight Screen — ZERO extra card boxes */
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-200 dark:border-[#2c2044] pb-4 text-xs sm:text-sm text-slate-600 dark:text-[#b8b8b8]">
                  <span><strong className="text-[#100820] dark:text-white">{quiz.mcqCount} MCQs</strong> (2m each)</span>
                  <span><strong className="text-[#100820] dark:text-white">{quiz.numericalCount} Numerical</strong> (12m each)</span>
                  <span><strong className="text-[#100820] dark:text-white">{quiz.totalMarks}</strong> total marks</span>
                  <span><strong className="text-[#100820] dark:text-white">{quiz.durationMinutes} min</strong> duration</span>
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  <p className="font-black text-[#100820] dark:text-white flex items-center gap-1.5">
                    <ShieldCheck size={16} className="text-[#582090] dark:text-[#c878f8]" />
                    Quiz Monitoring &amp; Academic Integrity Notice
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
                    <li>Questions are randomized per attempt. Answer keys stay hidden until submission.</li>
                    <li>Server-authoritative timer runs continuously ({quiz.durationMinutes} minutes) and auto-submits when expired.</li>
                    <li>Tab switches, focus changes, and fullscreen exits are logged with timestamps for review.</li>
                    <li>No silent video recording or facial recognition is performed. Accommodations: <strong>contactmavionix@gmail.com</strong>.</li>
                  </ul>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-[#2c2044] pt-5">
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-[#100820] dark:text-white flex items-center gap-1.5">
                      {cameraOk ? <Camera size={14} className="text-emerald-600" /> : <CameraOff size={14} className="text-slate-500" />}
                      Camera Check ({quiz.requireCamera ? 'Required' : 'Optional'})
                    </p>
                    <p className="text-slate-500 dark:text-[#b8b8b8]">
                      {cameraOk ? 'Camera live preview active (not silently recorded).' : 'Enable webcam preview to verify device readiness.'}
                    </p>
                    {cameraError && <p className="text-rose-600 dark:text-rose-300 font-semibold">{cameraError}</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {cameraOk && (
                      <video ref={videoRef} autoPlay playsInline muted style={{ transform: 'scaleX(-1)' }} className="h-14 w-20 rounded-lg border border-emerald-500 object-cover bg-[#100820]" />
                    )}
                    <button
                      type="button"
                      onClick={requestCamera}
                      className="rounded-lg border border-slate-300 dark:border-[#2c2044] bg-white dark:bg-[#181028] px-3.5 py-2 text-xs font-bold text-[#100820] dark:text-slate-100 cursor-pointer"
                    >
                      {cameraOk ? 'Recheck' : 'Test Camera'}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 border-t border-slate-200 dark:border-[#2c2044] pt-5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#582090]"
                  />
                  <span>
                    I agree to the academic integrity rules, consent to browser event monitoring during this quiz, and understand no silent video recording or biometric profiling is used.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStart}
                  style={{ background: '#582090', color: '#ffffff' }}
                  className="mvx-badge-white inline-flex h-11 w-full sm:w-auto sm:px-8 items-center justify-center gap-2 rounded-lg text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
                >
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <Maximize size={15} />}
                  Start Week {quiz.week} Quiz ({quiz.durationMinutes} min)
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
