import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, AlertCircle, Loader2, HelpCircle, RotateCcw } from 'lucide-react';
import type { LmsStatePayload, QuizQuestionClient } from './LmsTypes';

interface QuizBreakdownItem {
  id: string;
  correct: boolean;
  correctIndex: number;
  explanation: string;
}

export default function QuizModal({
  week,
  questions,
  bestScorePct,
  onClose,
  onSubmitted,
}: {
  week: number | null;
  questions: QuizQuestionClient[];
  bestScorePct?: number;
  onClose: () => void;
  onSubmitted: (nextState: LmsStatePayload) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    score: number;
    total: number;
    pct: number;
    breakdown: QuizBreakdownItem[];
  } | null>(null);

  useEffect(() => {
    setAnswers({});
    setResult(null);
    setError(null);
    if (week != null && typeof document !== 'undefined' && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, [week]);

  const handleClose = () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    onClose();
  };

  if (typeof document === 'undefined') return null;

  const handleSubmit = async () => {
    if (week == null) return;
    if (Object.keys(answers).length < questions.length) {
      setError('Please answer all questions before submitting.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/lms/quizzes/${week}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ answers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not grade quiz.');
        return;
      }
      setResult({ score: data.score, total: data.total, pct: data.pct, breakdown: data.breakdown });
      if (data.state) onSubmitted(data.state);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {week != null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="mvx-fullscreen-exam fixed inset-0 z-[130] flex h-[100dvh] w-screen flex-col overflow-hidden bg-white text-[#100820] dark:bg-[#100820] dark:text-white"
          role="dialog"
          aria-modal="true"
          aria-label={`Week ${week} Quiz`}
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#dfd8ec] bg-[#100820] px-4 sm:px-6 py-3 text-white dark:border-[#2c2044] shrink-0">
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#c878f8]">
                Week {week} Quiz · Full-Screen Mode
              </p>
              <h2 className="truncate text-sm sm:text-base font-black flex items-center gap-2">
                <HelpCircle size={16} />
                Weekly Quiz ({questions.length} Questions)
                {bestScorePct != null && (
                  <span className="text-xs font-bold text-emerald-400">
                    · Best: {bestScorePct}%
                  </span>
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Exit full-screen quiz"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#2c2044] bg-[#181028] text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 space-y-5">
              {error && (
                <div role="alert" className="flex items-start gap-2 border-l-2 border-rose-600 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {result && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 border-l-4 p-4 ${
                    result.pct >= 70
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200'
                      : 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/35 dark:text-amber-200'
                  }`}
                >
                  <div>
                    <p className="text-sm font-black">
                      You scored {result.score} / {result.total} ({result.pct}%)
                    </p>
                    <p className="text-xs opacity-90">
                      {result.pct >= 70 ? 'Score saved to your gradebook.' : 'Review the explanations below and retry anytime.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAnswers({});
                      setResult(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-current/30 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    Retake
                  </button>
                </div>
              )}

              <div className="divide-y divide-slate-200 dark:divide-[#2c2044]">
                {questions.map((q, qIdx) => {
                  const b = result?.breakdown.find((item) => item.id === q.id);
                  return (
                    <div key={q.id} className="py-5 space-y-3">
                      <p className="text-sm sm:text-base font-bold text-[#100820] dark:text-white leading-snug">
                        {qIdx + 1}. {q.prompt}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = answers[q.id] === optIdx;
                          const isRight = b && optIdx === b.correctIndex;
                          const isWrongPick = b && selected && !b.correct;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={Boolean(result)}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                              className={`w-full rounded-lg border px-4 py-2.5 text-left text-xs sm:text-sm font-medium transition cursor-pointer ${
                                isRight
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                                  : isWrongPick
                                  ? 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
                                  : selected
                                  ? 'border-[#582090] bg-[#f2ebf8] text-[#100820] font-bold dark:border-[#c878f8] dark:bg-[#181028] dark:text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#582090] dark:border-[#2c2044] dark:bg-[#100820] dark:text-slate-200'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {b && (
                        <p className="text-xs text-slate-600 dark:text-[#b8b8b8] pt-1">
                          <strong className={b.correct ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}>
                            {b.correct ? 'Correct: ' : 'Review: '}
                          </strong>
                          {b.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#dfd8ec] bg-[#f7f5fb] px-4 sm:px-6 py-3 dark:border-[#2c2044] dark:bg-[#181028] shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-300 dark:border-[#2c2044] px-4 py-2 text-xs font-bold text-[#100820] dark:text-slate-200 cursor-pointer"
            >
              Exit Quiz
            </button>
            {!result && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                style={{ background: '#582090', color: '#ffffff' }}
                className="mvx-badge-white inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                Submit Quiz
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
