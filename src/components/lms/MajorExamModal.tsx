import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Bookmark,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eraser,
  Loader2,
  Lock,
  Maximize,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatIstDateTime } from '../../utils/lmsSchedule';

export interface V2MajorExamItem {
  examType: 'midterm_1' | 'midterm_2' | 'final';
  code: 'TEST 1' | 'TEST 2' | 'TEST 3';
  title: string;
  afterWeek: number;
  coverageLabel: string;
  durationMinutes: number;
  totalMarks: number;
  objectiveMarks: number;
  subjectiveMarks: number;
  passingScore: number;
  maxAttempts: number;
  scheduledDate: string | null;
  enforceSundayWindow?: boolean;
  sundayWindow?: {
    isOpen: boolean;
    nextWindowStart: string;
    nextWindowEnd: string;
    msUntilOpen: number;
    msUntilClose: number;
    label: string;
  };
  requireCamera: boolean;
  requireFullscreen: boolean;
  requireSeb: boolean;
  maxFocusWarnings: number;
  eligible: boolean;
  attemptsCount: number;
  bestScorePct: number | null;
  passed: boolean;
  attempts: any[];
  activeAttempt: any | null;
}

const draftStorageKey = (attemptId: string) => `mvx-exam-draft-${attemptId}`;

export default function MajorExamModal({
  exam,
  onClose,
  onUpdated,
}: {
  exam: V2MajorExamItem | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [attempt, setAttempt] = useState<any | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [markedIds, setMarkedIds] = useState<Record<string, boolean>>({});
  const [visitedIds, setVisitedIds] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');

  const [consent, setConsent] = useState(false);
  const [cameraOk, setCameraOk] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [leaveWarning, setLeaveWarning] = useState<string | null>(null);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [incidents, setIncidents] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState<any | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const saveTimerRef = useRef<number | null>(null);

  const sebDetected =
    typeof navigator !== 'undefined' && /SafeExamBrowser|SEB\//i.test(navigator.userAgent);

  const isExamActive = Boolean(attempt && attempt.status === 'in_progress' && !submittedAttempt);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOk(false);
  }, []);

  const persistDraftLocal = useCallback((attemptId: string, nextAnswers: Record<string, string | number>) => {
    try {
      window.localStorage.setItem(draftStorageKey(attemptId), JSON.stringify(nextAnswers));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const clearDraftLocal = useCallback((attemptId: string) => {
    try {
      window.localStorage.removeItem(draftStorageKey(attemptId));
    } catch {
      // Ignore
    }
  }, []);

  const saveAnswersToServer = useCallback(
    async (attemptId: string, payloadAnswers: Record<string, string | number>, keepalive = false) => {
      if (!attemptId) return;
      setSaveState('saving');
      persistDraftLocal(attemptId, payloadAnswers);
      try {
        const res = await fetch(`/api/lms/v2/exams/attempts/${attemptId}/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          keepalive,
          body: JSON.stringify({ answers: payloadAnswers }),
        });
        if (res.ok) {
          const d = await res.json().catch(() => ({}));
          if (d.expired) {
            clearDraftLocal(attemptId);
            setSubmittedAttempt(d.attempt);
            setAttempt(null);
            stopCamera();
            if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
            onUpdated();
          } else {
            setSaveState('saved');
            setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
          }
        } else {
          setSaveState('offline');
        }
      } catch {
        setSaveState('offline');
      }
    },
    [clearDraftLocal, onUpdated, persistDraftLocal, stopCamera]
  );

  const beaconSave = useCallback((attemptId: string) => {
    if (!attemptId) return;
    persistDraftLocal(attemptId, answersRef.current);
    try {
      const url = `/api/lms/v2/exams/attempts/${attemptId}/save`;
      const body = JSON.stringify({ answers: answersRef.current });
      if (typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([body], { type: 'application/json' });
        navigator.sendBeacon(url, blob);
      } else {
        void fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          keepalive: true,
          body,
        });
      }
    } catch {
      // LocalStorage draft already stored above
    }
  }, [persistDraftLocal]);

  // Initialize modal state & restore saved server + localStorage answers when resuming
  useEffect(() => {
    if (!exam) return;
    setError(null);
    setSubmittedAttempt(null);
    setConfirmOpen(false);
    setConfirmChecked(false);
    setConsent(false);
    setCameraError(null);
    setLeaveWarning(null);
    setSectionFilter('ALL');
    setCurrentIdx(0);
    setMarkedIds({});
    setIsFullscreen(Boolean(document.fullscreenElement));

    if (exam.activeAttempt) {
      const srvAns = exam.activeAttempt.answers || {};
      let merged = { ...srvAns };
      try {
        const raw = window.localStorage.getItem(draftStorageKey(exam.activeAttempt.id));
        if (raw) {
          const localAns = JSON.parse(raw);
          if (localAns && typeof localAns === 'object') {
            merged = { ...srvAns, ...localAns };
          }
        }
      } catch {
        // Ignore malformed local draft
      }
      setAttempt(exam.activeAttempt);
      setAnswers(merged);
      setIncidents(exam.activeAttempt.incidentsCount || 0);
      const firstQ = exam.activeAttempt.questions?.[0]?.id;
      setVisitedIds(firstQ ? { [firstQ]: true } : {});
    } else {
      setAttempt(null);
      setAnswers({});
      setVisitedIds({});
      setIncidents(0);
    }

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      stopCamera();
    };
  }, [exam, stopCamera]);

  // Keep candidate's own <video> element bound whenever stream or layout re-renders
  useEffect(() => {
    if (videoRef.current && streamRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  });

  const logEvent = useCallback(async (attemptId: string, eventType: string, detail: string) => {
    setIncidents((n) => n + 1);
    try {
      await fetch(`/api/lms/v2/exams/attempts/${attemptId}/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        keepalive: true,
        body: JSON.stringify({ eventType, detail }),
      });
    } catch {
      // Offline tolerant
    }
  }, []);

  const requestCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOk(true);
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          setCameraOk(false);
          if (attempt?.id) {
            void logEvent(attempt.id, 'camera_disconnected', 'Webcam stream disconnected during formal examination.');
          }
        };
      }
    } catch {
      setCameraError('Webcam access denied or unavailable. Ensure HTTPS/localhost permission or request accommodation.');
      setCameraOk(false);
    }
  }, [attempt?.id, logEvent]);

  // Auto-prompt camera when resuming an in-progress camera-required exam
  useEffect(() => {
    if (isExamActive && exam?.requireCamera && !cameraOk && !streamRef.current) {
      void requestCamera();
    }
  }, [isExamActive, exam?.requireCamera, cameraOk, requestCamera]);

  const handleSubmit = useCallback(
    async (auto = false) => {
      if (!attempt) return;
      setBusy(true);
      setError(null);
      setConfirmOpen(false);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      try {
        const res = await fetch(`/api/lms/v2/exams/attempts/${attempt.id}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ answers: answersRef.current }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data?.error || 'Could not submit examination.');
          return;
        }
        clearDraftLocal(attempt.id);
        setSubmittedAttempt(data.attempt);
        setAttempt(null);
        stopCamera();
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        onUpdated();
      } catch {
        beaconSave(attempt.id);
        setError(
          auto
            ? 'Time ended while offline. Your answers are saved locally — reconnect to finish submission.'
            : 'Network error submitting examination. Your answers remain saved; reconnect and retry.'
        );
      } finally {
        setBusy(false);
      }
    },
    [attempt, beaconSave, clearDraftLocal, onUpdated, stopCamera]
  );

  // Server-authoritative countdown timer
  useEffect(() => {
    if (!isExamActive || !attempt) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(attempt.deadlineAt).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0) void handleSubmit(true);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [isExamActive, attempt, handleSubmit]);

  // Periodic 15s autosave
  useEffect(() => {
    if (!isExamActive || !attempt) return;
    const id = window.setInterval(() => {
      void saveAnswersToServer(attempt.id, answersRef.current, false);
    }, 15000);
    return () => window.clearInterval(id);
  }, [isExamActive, attempt, saveAnswersToServer]);

  // Anti-leave protection: beforeunload + history back-button lock + tab/focus/fullscreen monitoring + save-on-leave
  useEffect(() => {
    if (!isExamActive || !attempt) return;

    const lockedUrl = window.location.href;
    window.history.pushState({ mvxExamLock: true }, '', lockedUrl);

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      beaconSave(attempt.id);
      e.preventDefault();
      e.returnValue = 'Your examination is in progress. Your answers are saved, and leaving will be logged.';
      return e.returnValue;
    };

    const onPageHide = () => {
      beaconSave(attempt.id);
    };

    const onPopState = () => {
      window.history.pushState({ mvxExamLock: true }, '', lockedUrl);
      beaconSave(attempt.id);
      setLeaveWarning('Navigation away is locked until the examination is submitted or time expires. Your responses have been saved.');
      void logEvent(attempt.id, 'focus_lost', 'Attempted browser back navigation during exam.');
    };

    const onVis = () => {
      if (document.hidden) {
        beaconSave(attempt.id);
        void logEvent(attempt.id, 'tab_switch', 'Switched away from exam tab. Responses saved.');
        setLeaveWarning('Tab switch detected and logged. Your responses were saved automatically.');
      }
    };

    const onBlur = () => {
      beaconSave(attempt.id);
      void logEvent(attempt.id, 'focus_lost', 'Application lost window focus.');
    };

    const onFs = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs) {
        beaconSave(attempt.id);
        void logEvent(attempt.id, 'fullscreen_exit', 'Exited fullscreen mode during formal exam.');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLeaveWarning('You cannot exit the examination until it is submitted or time expires.');
      }
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('popstate', onPopState);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFs);
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isExamActive, attempt, beaconSave, logEvent]);

  const questions: any[] = attempt?.questions || [];

  const sections = useMemo(() => {
    const uniq = Array.from(new Set(questions.map((q) => String(q.section || 'General'))));
    return ['ALL', ...uniq];
  }, [questions]);

  const visibleIndices = useMemo(() => {
    if (sectionFilter === 'ALL') return questions.map((_, i) => i);
    return questions.map((q, i) => (String(q.section || 'General') === sectionFilter ? i : -1)).filter((i) => i >= 0);
  }, [questions, sectionFilter]);

  const isAnswered = useCallback(
    (qId: string) => {
      const val = answers[qId];
      return val !== undefined && val !== null && String(val).trim() !== '';
    },
    [answers]
  );

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let notVisited = 0;
    let notAnswered = 0;
    for (const q of questions) {
      const ans = isAnswered(q.id);
      const mk = Boolean(markedIds[q.id]);
      const vis = Boolean(visitedIds[q.id]);
      if (mk) marked++;
      if (ans) answered++;
      else if (vis) notAnswered++;
      else notVisited++;
    }
    return { answered, marked, notAnswered, notVisited, total: questions.length };
  }, [questions, isAnswered, markedIds, visitedIds]);

  const updateAnswer = (qId: string, val: string | number) => {
    setAnswers((prev) => {
      const next = { ...prev, [qId]: val };
      if (attempt?.id) {
        persistDraftLocal(attempt.id, next);
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          void saveAnswersToServer(attempt.id, next, false);
        }, 800);
      }
      return next;
    });
  };

  const clearResponse = (qId: string) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[qId];
      if (attempt?.id) {
        persistDraftLocal(attempt.id, next);
        void saveAnswersToServer(attempt.id, next, false);
      }
      return next;
    });
  };

  const jumpToQuestion = (idx: number) => {
    const q = questions[idx];
    if (!q) return;
    setCurrentIdx(idx);
    setVisitedIds((prev) => ({ ...prev, [q.id]: true }));
  };

  if (!exam || typeof document === 'undefined') return null;

  const formatClock = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const sundayLocked = Boolean(exam.enforceSundayWindow && !exam.sundayWindow?.isOpen && !exam.activeAttempt);

  const handleStart = async () => {
    setError(null);
    if (sundayLocked) {
      setError(`This examination runs on Sundays from 10:00 AM to 1:00 PM IST (3 hours). Next slot: ${exam.sundayWindow?.nextWindowStart ? formatIstDateTime(exam.sundayWindow.nextWindowStart) : 'Upcoming Sunday 10:00 AM IST'}.`);
      return;
    }
    if (!consent) {
      setError('Explicit consent is mandatory before starting this examination.');
      return;
    }
    if (exam.requireCamera && !cameraOk) {
      setError('Mandatory webcam check is incomplete. Enable live camera preview before entering.');
      return;
    }
    if (exam.requireSeb && !sebDetected) {
      setError('This examination requires Safe Exam Browser. Download the .seb config below.');
      return;
    }
    setBusy(true);
    try {
      if (exam.requireFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.().catch(() => {});
        setIsFullscreen(Boolean(document.fullscreenElement));
      }
      const res = await fetch(`/api/lms/v2/exams/${exam.examType}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ cameraConsent: consent, sebDetected }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not start examination.');
        return;
      }
      const started = data.attempt;
      setAttempt(started);
      setAnswers(started?.answers || {});
      const firstId = started?.questions?.[0]?.id;
      setVisitedIds(firstId ? { [firstId]: true } : {});
      setCurrentIdx(0);
    } catch {
      setError('Network error starting examination.');
    } finally {
      setBusy(false);
    }
  };

  const enterFullscreenAgain = async () => {
    await document.documentElement.requestFullscreen?.().catch(() => {});
    setIsFullscreen(Boolean(document.fullscreenElement));
  };

  const currentQuestion = questions[currentIdx];

  // ---------- ACTIVE FULL-SCREEN REAL CBT EXAM VIEW (NO CLOSE BUTTON!) ----------
  if (isExamActive && currentQuestion) {
    const lowTime = remainingSec < 900; // < 15 minutes
    const needsFullscreenResume = exam.requireFullscreen && !isFullscreen;

    return createPortal(
      <div
        className="mvx-fullscreen-exam fixed inset-0 z-[130] flex h-[100dvh] w-screen flex-col bg-[#f7f5fb] text-[#100820] dark:bg-[#100820] dark:text-white select-none"
        role="dialog"
        aria-modal="true"
        aria-label={`${exam.title} — Live Examination`}
      >
        {/* Top Real Exam Bar — NO Close / Exit button until exam finishes! */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd8ec] bg-[#100820] px-4 py-2.5 text-white dark:border-[#2c2044] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/mavionix-logo.png" alt="MaVionix" className="h-7 w-7 rounded object-contain shrink-0" />
            <div className="min-w-0 leading-tight">
              <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#c878f8] truncate">
                {exam.code} · LIVE PROCTORED EXAM · NO EXIT UNTIL SUBMITTED
              </p>
              <h1 className="text-xs sm:text-sm font-black truncate">{exam.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-[#2c2044] bg-[#181028] px-2.5 py-1 text-[10.5px] font-bold text-[#b8b8b8]">
              <Save size={11} className={saveState === 'offline' ? 'text-rose-400' : 'text-emerald-400'} />
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'offline'
                ? 'Saved locally (offline)'
                : lastSavedTime
                ? `Saved ${lastSavedTime}`
                : 'Autosave ON'}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-[10.5px] font-black tabular-nums ${
                incidents >= exam.maxFocusWarnings
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#2c2044] text-[#e9d5ff]'
              }`}
            >
              Warnings: {incidents}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black tabular-nums ${
                lowTime ? 'bg-rose-600 text-white' : 'bg-[#582090] text-white'
              }`}
            >
              <Clock size={13} />
              {formatClock(remainingSec)}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirmChecked(false);
                setConfirmOpen(true);
              }}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
            >
              Submit Exam
            </button>
          </div>
        </header>

        {/* Section Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd8ec] bg-white px-4 py-2 dark:border-[#2c2044] dark:bg-[#181028] shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {sections.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setSectionFilter(sec);
                  const first = questions.findIndex((q) => sec === 'ALL' || String(q.section || 'General') === sec);
                  if (first >= 0) jumpToQuestion(first);
                }}
                className={`rounded-lg px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  sectionFilter === sec
                    ? 'bg-[#582090] text-white'
                    : 'border border-slate-200 bg-[#f7f5fb] text-slate-700 hover:border-[#582090] dark:border-[#2c2044] dark:bg-[#100820] dark:text-[#b8b8b8]'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <p className="hidden sm:block text-[11px] font-semibold text-slate-500 dark:text-[#b8b8b8]">
            Window: Sunday 10:00 AM – 1:00 PM IST · Question {currentIdx + 1} of {questions.length}
          </p>
        </div>

        {leaveWarning && (
          <div className="flex items-center justify-between gap-2 bg-amber-500 px-4 py-1.5 text-xs font-bold text-[#100820] shrink-0">
            <span className="flex items-center gap-1.5">
              <ShieldAlert size={14} /> {leaveWarning}
            </span>
            <button type="button" onClick={() => setLeaveWarning(null)} className="underline text-[11px] cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Main CBT Split Layout: Question Stage + Right Palette & Live Candidate Webcam */}
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
          {/* Question Viewport */}
          <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto max-w-3xl space-y-5">
                {error && (
                  <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200">
                    {error}
                  </div>
                )}

                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-[#2c2044]">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#582090] px-2.5 py-1 text-xs font-black text-white tabular-nums">
                        Q{currentIdx + 1}
                      </span>
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#582090] dark:text-[#d8b4fe]">
                        {currentQuestion.section}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-600 dark:text-[#b8b8b8] tabular-nums">
                      {currentQuestion.marks} marks
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-bold text-[#100820] dark:text-white leading-relaxed select-text">
                    {currentQuestion.prompt}
                  </p>

                  {currentQuestion.codeSnippet && (
                    <pre className="overflow-x-auto rounded-xl border border-[#2c2044] bg-[#100820] p-4 text-xs text-[#e9d5ff] font-mono whitespace-pre-wrap select-text">
                      {currentQuestion.codeSnippet}
                    </pre>
                  )}

                  {currentQuestion.kind === 'mcq' && currentQuestion.options ? (
                    <div className="space-y-2.5 pt-1">
                      {currentQuestion.options.map((opt: string, optIdx: number) => {
                        const selected = answers[currentQuestion.id] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => updateAnswer(currentQuestion.id, optIdx)}
                            className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-xs sm:text-sm transition cursor-pointer ${
                              selected
                                ? 'border-[#582090] bg-[#f2ebf8] font-bold text-[#100820] dark:border-[#c878f8] dark:bg-[#582090]/35 dark:text-white'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-[#582090] dark:border-[#2c2044] dark:bg-[#100820] dark:text-slate-200'
                            }`}
                          >
                            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-black ${
                              selected
                                ? 'border-[#582090] bg-[#582090] text-white dark:border-[#c878f8]'
                                : 'border-slate-300 text-slate-500 dark:border-[#2c2044] dark:text-[#b8b8b8]'
                            }`}>
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : currentQuestion.kind === 'numerical' ? (
                    <div className="space-y-1.5 pt-1">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                        Numeric Answer {currentQuestion.unit ? `(${currentQuestion.unit})` : ''}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={String(answers[currentQuestion.id] ?? '')}
                        onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                        placeholder={`Enter number${currentQuestion.unit ? ` in ${currentQuestion.unit}` : ''}`}
                        className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono text-[#100820] focus:border-[#582090] focus:outline-none dark:border-[#2c2044] dark:bg-[#100820] dark:text-white select-text"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                        {currentQuestion.kind === 'coding' ? 'Code Solution' : 'Detailed Engineering Answer'}
                      </label>
                      <textarea
                        rows={currentQuestion.kind === 'coding' ? 11 : 7}
                        value={String(answers[currentQuestion.id] ?? '')}
                        onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                        placeholder="Write your solution clearly. Responses autosave continuously..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs sm:text-sm font-mono text-[#100820] focus:border-[#582090] focus:outline-none dark:border-[#2c2044] dark:bg-[#100820] dark:text-white resize-y select-text"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Action Toolbar */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dfd8ec] bg-white px-4 py-3 dark:border-[#2c2044] dark:bg-[#181028] shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => jumpToQuestion(Math.max(0, currentIdx - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 disabled:opacity-40 dark:border-[#2c2044] dark:bg-[#100820] dark:text-slate-200 cursor-pointer"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMarkedIds((p) => ({ ...p, [currentQuestion.id]: true }));
                    if (currentIdx < questions.length - 1) jumpToQuestion(currentIdx + 1);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#582090] bg-[#f2ebf8] px-3 py-2 text-xs font-bold text-[#582090] dark:border-[#c878f8] dark:bg-[#582090]/25 dark:text-[#e9d5ff] cursor-pointer"
                >
                  <Bookmark size={13} /> Mark for Review &amp; Next
                </button>
                <button
                  type="button"
                  onClick={() => clearResponse(currentQuestion.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 dark:border-[#2c2044] dark:bg-[#100820] dark:text-[#b8b8b8] cursor-pointer"
                >
                  <Eraser size={13} /> Clear Response
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  void saveAnswersToServer(attempt.id, answersRef.current, false);
                  setMarkedIds((p) => {
                    if (!p[currentQuestion.id]) return p;
                    const n = { ...p };
                    delete n[currentQuestion.id];
                    return n;
                  });
                  if (currentIdx < questions.length - 1) jumpToQuestion(currentIdx + 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#582090] px-4 py-2 text-xs font-black uppercase tracking-wider text-white hover:bg-[#401070] cursor-pointer"
              >
                Save &amp; Next <ChevronRight size={14} />
              </button>
            </footer>
          </div>

          {/* Right Sidebar: Always-Visible Live Candidate Video + Question Palette */}
          <aside className="flex w-full lg:w-72 xl:w-80 shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-[#dfd8ec] bg-white dark:border-[#2c2044] dark:bg-[#181028] overflow-y-auto">
            {/* Pinned Candidate Live Camera Feed (ALWAYS shown to candidate!) */}
            <div className="border-b border-[#dfd8ec] p-3.5 dark:border-[#2c2044]">
              <div className="mb-2 flex items-center justify-between text-[10.5px] font-black uppercase tracking-wider">
                <span className={`inline-flex items-center gap-1.5 ${cameraOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {cameraOk ? <Camera size={13} /> : <CameraOff size={13} />}
                  {cameraOk ? 'Live Candidate Video' : 'Camera Disconnected'}
                </span>
                {cameraOk ? (
                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] text-white">ON</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void requestCamera()}
                    className="inline-flex items-center gap-1 rounded bg-[#582090] px-2 py-0.5 text-[9.5px] text-white cursor-pointer"
                  >
                    <RotateCcw size={10} /> Reconnect
                  </button>
                )}
              </div>
              <div className="relative overflow-hidden rounded-xl border border-[#2c2044] bg-[#100820] aspect-[16/10]">
                {cameraOk ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ transform: 'scaleX(-1)' }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center text-[11px] text-[#b8b8b8]">
                    <CameraOff size={20} className="mb-1 text-rose-400" />
                    Enable webcam to continue proctored monitoring.
                  </div>
                )}
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500 dark:text-[#b8b8b8]">
                Self-view active throughout the exam. No silent recording or facial recognition.
              </p>
            </div>

            {/* Live Status Legend */}
            <div className="grid grid-cols-2 gap-2 border-b border-[#dfd8ec] p-3.5 text-[10.5px] font-bold dark:border-[#2c2044]">
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded bg-emerald-600 text-center text-[9px] leading-4 text-white tabular-nums">{stats.answered}</span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded bg-rose-600 text-center text-[9px] leading-4 text-white tabular-nums">{stats.notAnswered}</span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded bg-[#582090] text-center text-[9px] leading-4 text-white tabular-nums">{stats.marked}</span>
                <span>Marked Review</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border border-slate-300 bg-slate-100 text-center text-[9px] leading-4 text-slate-700 dark:border-[#2c2044] dark:bg-[#100820] dark:text-[#b8b8b8] tabular-nums">{stats.notVisited}</span>
                <span>Not Visited</span>
              </div>
            </div>

            {/* Clickable Question Palette Grid */}
            <div className="p-3.5 space-y-2.5 flex-1">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                Question Palette ({visibleIndices.length})
              </p>
              <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
                {visibleIndices.map((idx) => {
                  const q = questions[idx];
                  const isCurr = idx === currentIdx;
                  const ans = isAnswered(q.id);
                  const mk = Boolean(markedIds[q.id]);
                  const vis = Boolean(visitedIds[q.id]);

                  const cls = mk
                    ? 'bg-[#582090] text-white border-[#582090]'
                    : ans
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : vis
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-[#100820] dark:text-[#b8b8b8] dark:border-[#2c2044]';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => jumpToQuestion(idx)}
                      className={`h-8 rounded-lg border text-xs font-black tabular-nums cursor-pointer ${cls} ${
                        isCurr ? 'ring-2 ring-[#c878f8] ring-offset-1 dark:ring-offset-[#181028]' : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>

        {/* Fullscreen Lock Overlay if Candidate Exits Fullscreen Mid-Exam */}
        {needsFullscreenResume && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center bg-[#100820]/95 p-6 text-center text-white">
            <div className="max-w-md space-y-4 rounded-2xl border border-[#c878f8]/50 bg-[#181028] p-6">
              <Maximize size={34} className="mx-auto text-[#c878f8]" />
              <h2 className="text-xl font-black">Fullscreen Required to Continue</h2>
              <p className="text-xs text-[#b8b8b8] leading-relaxed">
                You exited fullscreen mode. This event has been logged and all your answers are safely saved. Re-enter fullscreen to resume your examination — the server clock ({formatClock(remainingSec)}) continues running.
              </p>
              <button
                type="button"
                onClick={() => void enterFullscreenAgain()}
                className="w-full rounded-xl bg-[#582090] py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-[#602098] cursor-pointer"
              >
                Re-Enter Fullscreen &amp; Resume
              </button>
            </div>
          </div>
        )}

        {/* Final Submit Confirmation Dialog */}
        {confirmOpen && (
          <div className="fixed inset-0 z-[135] flex items-center justify-center bg-[#100820]/85 p-4">
            <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#dfd8ec] bg-white p-5 text-[#100820] dark:border-[#2c2044] dark:bg-[#181028] dark:text-white">
              <h2 className="text-base font-black">Submit {exam.title}?</h2>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-950/40">
                  <p className="text-lg font-black text-emerald-700 dark:text-emerald-300 tabular-nums">{stats.answered}</p>
                  <p className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-200">Answered</p>
                </div>
                <div className="rounded-lg bg-rose-50 p-2.5 dark:bg-rose-950/40">
                  <p className="text-lg font-black text-rose-700 dark:text-rose-300 tabular-nums">{stats.total - stats.answered}</p>
                  <p className="text-[10px] font-bold uppercase text-rose-800 dark:text-rose-200">Unanswered</p>
                </div>
                <div className="rounded-lg bg-[#f2ebf8] p-2.5 dark:bg-[#582090]/30">
                  <p className="text-lg font-black text-[#582090] dark:text-[#d8b4fe] tabular-nums">{stats.marked}</p>
                  <p className="text-[10px] font-bold uppercase text-[#582090] dark:text-[#d8b4fe]">Marked</p>
                </div>
              </div>
              <label className="flex items-start gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  onChange={(e) => setConfirmChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#582090]"
                />
                <span>I confirm I am finished and want to permanently submit this examination.</span>
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold dark:border-[#2c2044] cursor-pointer"
                >
                  Continue Exam
                </button>
                <button
                  type="button"
                  disabled={!confirmChecked || busy}
                  onClick={() => void handleSubmit(false)}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Submitting...' : 'Confirm Final Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>,
      document.body
    );
  }

  // ---------- PRE-EXAM PREFLIGHT / RESULT VIEW (FULL-SCREEN, NO EXTRA CARDS) ----------
  return createPortal(
    <div
      className="mvx-fullscreen-exam fixed inset-0 z-[130] flex h-[100dvh] w-screen flex-col overflow-hidden bg-white text-[#100820] dark:bg-[#100820] dark:text-white"
      role="dialog"
      aria-modal="true"
      aria-label={exam.title}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd8ec] bg-[#100820] px-4 sm:px-6 py-3 text-white dark:border-[#2c2044] shrink-0">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#c878f8]">
            {exam.code} · Formal Proctored Exam · Sunday 10:00 AM – 1:00 PM IST (3 Hours) · Full-Screen
          </p>
          <h2 className="truncate text-sm sm:text-base font-black text-white">
            {exam.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            if (document.fullscreenElement) {
              document.exitFullscreen?.().catch(() => {});
            }
            onClose();
          }}
          aria-label="Exit full-screen examination preview"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2c2044] bg-[#181028] text-white cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {error && (
            <div role="alert" className="flex items-start gap-2 border-l-2 border-rose-600 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {submittedAttempt ? (
            <div className="border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 p-5 space-y-2">
              <h3 className="text-lg font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                <CheckCircle2 size={20} />
                {exam.title} Submitted
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                Objective score (auto-graded): <strong>{submittedAttempt.objectiveScore} / {submittedAttempt.objectiveMax}</strong>.
                Subjective, coding &amp; architecture answers ({submittedAttempt.subjectiveMax} marks) are queued for authorized instructor evaluation.
                Logged proctoring events: <strong>{submittedAttempt.incidentsCount}</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Sunday 10 AM – 1 PM IST Window Line */}
              <div className={`border-l-4 pl-3.5 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                !sundayLocked
                  ? 'border-emerald-600 text-emerald-900 dark:text-emerald-200'
                  : 'border-amber-500 text-amber-900 dark:text-amber-200'
              }`}>
                <span className="font-bold flex items-center gap-1.5">
                  <Clock size={14} />
                  Schedule: Every Sunday, 10:00 AM – 1:00 PM IST (Exact 3 Hours)
                </span>
                <span className="font-black uppercase text-[10.5px]">
                  {!exam.enforceSundayWindow
                    ? 'Open (Admin Override)'
                    : exam.sundayWindow?.isOpen
                    ? 'LIVE NOW — Closes 1:00 PM IST'
                    : `Next: ${exam.sundayWindow?.nextWindowStart ? formatIstDateTime(exam.sundayWindow.nextWindowStart) : 'Sunday 10:00 AM IST'}`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-slate-200 dark:border-[#2c2044] py-3.5 text-xs sm:text-sm text-slate-600 dark:text-[#b8b8b8]">
                <span><strong className="text-[#100820] dark:text-white">180 min</strong> (3h)</span>
                <span><strong className="text-[#100820] dark:text-white">{exam.totalMarks}</strong> total marks</span>
                <span><strong className="text-[#100820] dark:text-white">{exam.passingScore}%</strong> pass score</span>
                <span><strong className="text-[#100820] dark:text-white">{exam.attemptsCount} / {exam.maxAttempts}</strong> attempts used</span>
              </div>

              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                <p className="font-black text-sm text-[#100820] dark:text-white flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-[#582090] dark:text-[#c878f8]" />
                  Examination Coverage &amp; Proctoring Rules
                </p>
                <p><strong>Coverage:</strong> {exam.coverageLabel}</p>
                <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                  <li><strong>No Exit Until Finished:</strong> Close and Back buttons stay locked during the exam. Every answer autosaves continuously and via beacon on interruption so you can resume right where you left off.</li>
                  <li><strong>Candidate Live Video:</strong> Your webcam preview stays pinned on screen throughout the entire exam.</li>
                  <li><strong>Server-Authoritative Timer:</strong> Time keeps running on the server until 1:00 PM IST (or 180 min elapsed), then auto-submits your latest saved answers.</li>
                  <li><strong>Honest Security Note:</strong> Standard browser fullscreen cannot lock OS shortcuts (Alt+Tab). Launch via <strong>Safe Exam Browser (.seb)</strong> on desktop for stronger lockdown. No silent video recording or facial recognition is used.</li>
                </ul>
              </div>

              {/* Camera Preflight with Live Preview */}
              <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-[#100820] dark:text-white flex items-center gap-1.5">
                    {cameraOk ? <Camera size={15} className="text-emerald-600" /> : <CameraOff size={15} className="text-rose-500" />}
                    Webcam Preflight ({exam.requireCamera ? 'Mandatory' : 'Optional'})
                  </p>
                  <p className="text-slate-500 dark:text-[#b8b8b8]">
                    {cameraOk ? 'Camera verified. Self-view stays visible during the exam.' : 'Enable webcam permission to preview your live video before starting.'}
                  </p>
                  {cameraError && <p className="text-rose-600 dark:text-rose-300 font-semibold">{cameraError}</p>}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {cameraOk && (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{ transform: 'scaleX(-1)' }}
                      className="h-16 w-24 rounded-lg border-2 border-emerald-500 object-cover bg-[#100820]"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => void requestCamera()}
                    className="rounded-lg border border-slate-300 dark:border-[#2c2044] bg-white dark:bg-[#181028] px-3.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {cameraOk ? 'Verified' : 'Enable Camera'}
                  </button>
                </div>
              </div>

              {/* Safe Exam Browser */}
              <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <p className="font-bold text-[#100820] dark:text-white flex items-center gap-1.5">
                    <Lock size={14} className={sebDetected ? 'text-emerald-600' : 'text-[#582090] dark:text-[#c878f8]'} />
                    Safe Exam Browser: {sebDetected ? 'Detected' : 'Not Detected (Standard Browser)'}
                  </p>
                  <p className="text-slate-500 dark:text-[#b8b8b8]">
                    {exam.requireSeb
                      ? 'Required by administrator. Launch the downloaded .seb file on desktop.'
                      : 'Recommended desktop lockdown config for formal examinations.'}
                  </p>
                </div>
                <a
                  href={`/api/lms/v2/exams/${exam.examType}/seb-config`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#582090]/35 bg-[#f2ebf8] px-3 py-2 text-xs font-bold text-[#582090] dark:border-[#c878f8]/40 dark:bg-[#582090]/25 dark:text-[#e9d5ff]"
                >
                  <Download size={13} />
                  Download .seb Config
                </a>
              </div>

              <label className="flex items-start gap-2.5 border-t border-slate-200 dark:border-[#2c2044] pt-4 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#582090]"
                />
                <span>
                  I understand and consent to live candidate webcam self-view, fullscreen lock, save-on-leave protection, and timestamped focus/tab event logging during this 180-minute Sunday examination.
                </span>
              </label>

              {exam.attemptsCount >= exam.maxAttempts ? (
                <div className="border-l-4 border-amber-500 bg-amber-50 p-3.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 flex items-center gap-2">
                  <ShieldAlert size={15} />
                  Maximum attempts ({exam.maxAttempts}) completed. Review your results below.
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy || !exam.eligible || sundayLocked}
                  onClick={() => void handleStart()}
                  className="inline-flex h-11 w-full sm:w-auto sm:px-8 items-center justify-center gap-2 rounded-lg bg-[#582090] text-xs font-black uppercase tracking-wider text-white hover:bg-[#401070] cursor-pointer disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Maximize size={15} />
                  )}
                  {sundayLocked
                    ? `Opens Sunday 10:00 AM IST`
                    : `Begin ${exam.title} (180 Minutes)`}
                </button>
              )}

              {exam.attempts.length > 0 && (
                <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">
                    Previous Attempts
                  </p>
                  <div className="divide-y divide-slate-200 dark:divide-[#2c2044]">
                    {exam.attempts.map((a) => (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                        <span>
                          <strong>Attempt #{a.attemptNumber}</strong> · Objective {a.objectiveScore}/{a.objectiveMax}
                          {a.totalScore != null ? ` · Total ${a.totalScore}/100 (${a.pct}%)` : ' · Awaiting instructor grading'}
                        </span>
                        <span className="font-bold uppercase text-[10px] text-slate-500 dark:text-[#b8b8b8]">
                          {a.incidentsCount} event{a.incidentsCount === 1 ? '' : 's'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
