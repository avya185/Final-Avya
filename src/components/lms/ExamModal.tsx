import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Clock, AlertCircle, CheckCircle2, Loader2, ShieldCheck, Send, Play } from 'lucide-react';
import type { ExamAttemptSummary, ExamConfig, LmsStatePayload } from './LmsTypes';

export default function ExamModal({
  examType,
  config,
  attempts,
  unlocked,
  onClose,
  onStateChange,
}: {
  examType: 'midterm' | 'final' | null;
  config?: ExamConfig;
  attempts: ExamAttemptSummary[];
  unlocked: boolean;
  onClose: () => void;
  onStateChange: (nextState: LmsStatePayload) => void;
}) {
  const [activeAttempt, setActiveAttempt] = useState<ExamAttemptSummary | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [remainingSec, setRemainingSec] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<ExamAttemptSummary | null>(null);

  useEffect(() => {
    setError(null);
    setLastSubmitted(null);
    const inProg = attempts.find((a) => a.status === 'in_progress') || null;
    setActiveAttempt(inProg);
    setAnswers(inProg?.answers || {});
    if (examType && typeof document !== 'undefined' && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, [examType, attempts]);

  const handleClose = () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    onClose();
  };

  useEffect(() => {
    if (!activeAttempt || activeAttempt.status !== 'in_progress') return;
    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(activeAttempt.deadlineAt).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [activeAttempt]);

  if (typeof document === 'undefined') return null;

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStart = async () => {
    if (!examType) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/lms/exams/${examType}/start`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not start examination.');
        return;
      }
      setActiveAttempt(data.attempt);
      setAnswers(data.attempt?.answers || {});
      if (data.state) onStateChange(data.state);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeAttempt) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/lms/exams/${activeAttempt.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ answers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not submit examination.');
        return;
      }
      setActiveAttempt(null);
      setLastSubmitted(data.attempt);
      if (data.state) onStateChange(data.state);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const questions = activeAttempt?.questions || [];

  return createPortal(
    <AnimatePresence>
      {examType && config && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="mvx-fullscreen-exam fixed inset-0 z-[130] flex h-[100dvh] w-screen flex-col overflow-hidden bg-white text-[#100820] dark:bg-[#100820] dark:text-white"
          role="dialog"
          aria-modal="true"
          aria-label={config.title}
        >
          {/* Full-Screen Header */}
          <div className="flex items-center justify-between gap-4 border-b border-[#dfd8ec] bg-[#100820] px-4 sm:px-6 py-3 text-white dark:border-[#2c2044] shrink-0">
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#c878f8]">
                {examType === 'midterm' ? 'Mid-Term Examination · Full-Screen' : 'Final Examination · Full-Screen'}
              </p>
              <h2 className="truncate text-sm sm:text-base font-black leading-snug">
                {config.title}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeAttempt && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#582090] px-3 py-1 text-xs font-black text-white tabular-nums">
                  <Clock size={13} />
                  {formatClock(remainingSec)}
                </span>
              )}
              {!activeAttempt && (
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Exit full-screen examination"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2c2044] bg-[#181028] text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 space-y-5">
              {error && (
                <div role="alert" className="flex items-start gap-2 border-l-2 border-rose-600 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {lastSubmitted && (
                <div className="border-l-4 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 p-4 space-y-2">
                  <p className="text-sm font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    Attempt #{lastSubmitted.attemptNumber} Submitted!
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-200/90">
                    Objective auto-graded score: <strong>{lastSubmitted.objectiveScore} / {lastSubmitted.objectiveMax}</strong>.
                    {lastSubmitted.subjectiveMax > 0
                      ? ` Written, coding & architecture answers (${lastSubmitted.subjectiveMax} marks) are now queued for instructor evaluation.`
                      : ` Final Result: ${lastSubmitted.pct}% (${lastSubmitted.passed ? 'Passed' : 'Below 70%'}).`}
                  </p>
                  {lastSubmitted.weakTopics.length > 0 && (
                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      <strong>Recommended revision topics:</strong> {lastSubmitted.weakTopics.join(', ')}.
                    </p>
                  )}
                </div>
              )}

              {activeAttempt ? (
                <div className="divide-y divide-slate-200 dark:divide-[#2c2044]">
                  {questions.map((q, idx) => (
                    <div key={q.id} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                          {q.section}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-[#b8b8b8] tabular-nums">
                          {q.marks} marks
                        </span>
                      </div>
                      <p className="text-sm sm:text-base font-bold text-[#100820] dark:text-white leading-snug">
                        Q{idx + 1}. {q.prompt}
                      </p>
                      {q.codeSnippet && (
                        <pre className="mvx-code-block rounded-lg bg-[#100820] p-3.5 text-xs text-slate-100 whitespace-pre-wrap">
                          {q.codeSnippet}
                        </pre>
                      )}
                      {q.kind === 'mcq' && q.options ? (
                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const selected = answers[q.id] === optIdx;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                                className={`w-full rounded-lg border px-4 py-2.5 text-left text-xs sm:text-sm font-medium transition cursor-pointer ${
                                  selected
                                    ? 'border-[#582090] bg-[#f2ebf8] text-[#100820] font-bold dark:border-[#c878f8] dark:bg-[#181028] dark:text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#582090] dark:border-[#2c2044] dark:bg-[#100820] dark:text-slate-200'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <textarea
                          rows={q.kind === 'coding' ? 8 : 5}
                          value={String(answers[q.id] ?? '')}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder={
                            q.kind === 'coding'
                              ? 'Write your clean code solution and brief explanation...'
                              : 'Write your clear, structured answer...'
                          }
                          className="mvx-auth-input w-full rounded-lg border border-slate-300 dark:border-[#2c2044] bg-white dark:bg-[#181028] px-3.5 py-2.5 text-sm resize-y"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-200 dark:border-[#2c2044] pb-4 text-xs sm:text-sm text-slate-700 dark:text-[#b8b8b8]">
                    <span><strong className="text-[#100820] dark:text-white">{config.durationMinutes} min</strong> duration</span>
                    <span><strong className="text-[#100820] dark:text-white">{config.totalMarks}</strong> total marks</span>
                    <span><strong className="text-[#100820] dark:text-white">{config.passingScore}%</strong> pass score</span>
                    <span><strong className="text-[#100820] dark:text-white">{attempts.length} / {config.maxAttempts}</strong> attempts used</span>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    <p className="font-black text-[#100820] dark:text-white flex items-center gap-1.5">
                      <ShieldCheck size={15} className="text-[#582090] dark:text-[#c878f8]" />
                      Examination Pattern &amp; Policy
                    </p>
                    <p>
                      Objective questions ({config.objectiveMarks} marks) are auto-graded instantly by the server. Written, coding, and architecture questions ({config.subjectiveMarks} marks) are reviewed and scored by your instructor. Questions are randomized per attempt and validated against a server-side deadline.
                    </p>
                  </div>

                  <div className="border-t border-slate-200 dark:border-[#2c2044] pt-4 space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-[#b8b8b8]">Attempt History</h3>
                    {attempts.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-[#b8b8b8]">No attempts yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-[#2c2044]">
                        {attempts.map((a) => (
                          <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                            <div>
                              <p className="font-black text-[#100820] dark:text-white">
                                Attempt #{a.attemptNumber} · <span className="capitalize">{a.status.replace('_', ' ')}</span>
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-[#b8b8b8]">
                                Objective: {a.objectiveScore}/{a.objectiveMax}
                                {a.subjectiveMax > 0 && ` · Practical: ${a.subjectiveScore ?? 'Pending'}/${a.subjectiveMax}`}
                              </p>
                              {a.feedback && (
                                <p className="text-[11px] text-[#582090] dark:text-[#c878f8] mt-0.5">
                                  Feedback: {a.feedback}
                                </p>
                              )}
                              {a.weakTopics.length > 0 && a.passed === false && (
                                <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                                  Revise: {a.weakTopics.join(', ')}
                                </p>
                              )}
                            </div>
                            <span
                              className={`rounded-full px-3 py-1 text-[10.5px] font-black uppercase tracking-wider tabular-nums ${
                                a.passed === true
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : a.passed === false
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              }`}
                            >
                              {a.pct != null ? `${a.pct}% · ${a.passed ? 'Passed' : 'Retake Needed'}` : 'Awaiting Review'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dfd8ec] bg-[#f7f5fb] px-4 sm:px-6 py-3 dark:border-[#2c2044] dark:bg-[#181028] shrink-0">
            {!activeAttempt ? (
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-slate-300 dark:border-[#2c2044] px-4 py-2 text-xs font-bold text-[#100820] dark:text-slate-200 cursor-pointer"
              >
                Exit
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-[#b8b8b8]">
                Submit to exit full-screen examination.
              </span>
            )}

            {activeAttempt ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleSubmit}
                style={{ background: '#059669', color: '#ffffff' }}
                className="mvx-badge-white inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Submit Examination
              </button>
            ) : (
              <button
                type="button"
                disabled={busy || !unlocked || attempts.length >= config.maxAttempts}
                onClick={handleStart}
                style={{ background: '#582090', color: '#ffffff' }}
                className="mvx-badge-white inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
                {!unlocked ? 'Complete Prerequisites First' : attempts.length > 0 ? 'Start Retake Attempt' : 'Begin Examination'}
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
