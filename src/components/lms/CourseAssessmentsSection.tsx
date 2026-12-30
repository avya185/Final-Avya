import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Clock,
  FolderGit2,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { formatIstDate, formatIstDateTime } from '../../utils/lmsSchedule';
import ProctoredQuizModal, { type V2QuizItem } from './ProctoredQuizModal';
import MajorExamModal, { type V2MajorExamItem } from './MajorExamModal';
import ProjectDetailModal, { type V2ProjectItem } from './ProjectDetailModal';

interface V2OverviewPayload {
  enrolled: boolean;
  bankCounts: { totalWeeks: number; totalMcq: number; totalNum: number; totalQuestions: number };
  weeklyQuizzes: V2QuizItem[];
  majorExams: V2MajorExamItem[];
  projects: V2ProjectItem[];
  gradebook: {
    weights: { quizzes: number; projects: number; exams: number };
    quizAvgPct: number;
    quizzesWeighted: number;
    projAvgPct: number;
    projectsWeighted: number;
    examAvgPct: number;
    examsWeighted: number;
    overallWeighted: number;
    totalLessonsRequired?: number;
    allLessonsCompleted?: boolean;
    allQuizzesPassed?: boolean;
    allProjectsOnTime?: boolean;
    missedDeadlineProjects?: string[];
    allProjectsApproved?: boolean;
    allMajorExamsPassed?: boolean;
    blockers?: string[];
    certificateEligible: boolean;
  };
}

export default function CourseAssessmentsSection({
  mode,
}: {
  mode: 'quizzes_and_exams' | 'projects';
}) {
  const [data, setData] = useState<V2OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<V2QuizItem | null>(null);
  const [activeExam, setActiveExam] = useState<V2MajorExamItem | null>(null);
  const [activeProject, setActiveProject] = useState<V2ProjectItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lms/v2/overview', { credentials: 'include' });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="py-12 text-center text-xs font-semibold text-slate-500">
        <Loader2 size={18} className="mx-auto mb-2 animate-spin text-purple-600" />
        Loading programme assessments...
      </div>
    );
  }

  if (!data) return null;

  if (mode === 'projects') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <p className="font-bold text-[#100820] dark:text-white flex items-center gap-1.5">
            <FolderGit2 size={15} className="text-[#582090] dark:text-[#c878f8]" />
            Six Major Graded Projects (50% Weight)
          </p>
          <span className="tabular-nums font-semibold">
            Avg: {data.gradebook.projAvgPct}% · Weighted: {data.gradebook.projectsWeighted}/50
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
          {data.projects.map((p) => {
            const sub = p.submission;
            const isAutoZero =
              sub?.marks === 0 && (sub?.feedback || '').includes('Automatically marked 0');
            const isMissed = isAutoZero || (p.isPastDue && !sub?.submittedAt);
            const statusText = isMissed
              ? '0 Marked'
              : sub?.marks != null
              ? `${sub.marks}/100`
              : sub?.status === 'submitted'
              ? 'Submitted'
              : sub?.status === 'in_progress'
              ? 'Draft'
              : 'Not Started';

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveProject(p)}
                className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-3.5 px-1 text-left hover:bg-[#f7f5fb] dark:hover:bg-[#181028] transition-colors cursor-pointer"
              >
                <div className="min-w-0 space-y-0.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                    <span>{p.code}</span>
                    <span className="text-slate-300 dark:text-[#2c2044]">·</span>
                    <span>{p.weeksLabel}</span>
                    {p.isFinalCapstone && (
                      <>
                        <span className="text-slate-300 dark:text-[#2c2044]">·</span>
                        <span>Final Capstone</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#100820] dark:text-white leading-snug">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-[#b8b8b8] line-clamp-1">{p.summary}</p>
                </div>

                <div className="flex shrink-0 items-center justify-between sm:justify-end gap-3 text-[11px]">
                  <span className="text-slate-500 dark:text-[#b8b8b8] tabular-nums">
                    {p.deadlineAt ? `Due ${formatIstDate(p.deadlineAt, false)}` : p.weeksLabel}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      isMissed
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200'
                        : sub?.marks != null
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : sub?.status === 'submitted'
                        ? 'bg-[#f2ebf8] text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]'
                        : 'text-slate-500 dark:text-[#b8b8b8]'
                    }`}
                  >
                    {statusText}
                  </span>
                  <span className="font-bold text-[#582090] dark:text-[#c878f8] whitespace-nowrap">
                    {sub?.submittedAt ? 'View →' : 'Open →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <ProjectDetailModal
          project={activeProject}
          onClose={() => setActiveProject(null)}
          onSaved={() => void load()}
        />
      </div>
    );
  }

  const requestFullScreenNow = () => {
    if (typeof document !== 'undefined' && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  // mode === 'quizzes_and_exams' -> Flat divided lists (ZERO nested cards!) + true fullscreen launch
  return (
    <div className="space-y-8">
      {/* A. WEEKLY QUIZZES (12 × 25 Questions = 240 MCQ + 60 Numerical) */}
      <section className="space-y-3" aria-label="Weekly Quizzes">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-[#100820] dark:text-white flex items-center gap-1.5">
              <ClipboardCheck size={16} className="text-[#582090] dark:text-[#c878f8]" />
              A. Weekly Quizzes (12 Quizzes · 20 MCQ + 5 Numerical each)
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#b8b8b8]">
              {data.bankCounts.totalMcq} MCQs + {data.bankCounts.totalNum} Numerical = {data.bankCounts.totalQuestions} questions · Opens full-screen · 30% weight
            </p>
          </div>
          <span className="text-xs font-bold tabular-nums text-[#582090] dark:text-[#c878f8]">
            Weighted: {data.gradebook.quizzesWeighted}/30
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
          {data.weeklyQuizzes.map((q) => (
            <button
              key={q.week}
              type="button"
              onClick={() => {
                requestFullScreenNow();
                setActiveQuiz(q);
              }}
              className="flex w-full items-center justify-between gap-3 py-3 px-1.5 text-left hover:bg-[#f7f5fb] dark:hover:bg-[#181028] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[11px] font-black tabular-nums ${
                  q.passed
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-[#f2ebf8] text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]'
                }`}>
                  Q{q.week}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#100820] dark:text-white truncate">
                    Week {q.week} Quiz · {q.topicTitle}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#b8b8b8] tabular-nums">
                    {q.mcqCount} MCQ + {q.numericalCount} Numerical · {q.durationMinutes} min · {q.attemptsCount > 0 ? `${q.attemptsCount} attempt${q.attemptsCount === 1 ? '' : 's'}` : '25 Qs'}
                  </p>
                </div>
              </div>
              <span className={`shrink-0 text-xs font-black tabular-nums ${
                q.passed
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : q.attemptsCount > 0
                  ? 'text-amber-600 dark:text-amber-300'
                  : 'text-[#582090] dark:text-[#c878f8]'
              }`}>
                {q.bestScorePct != null ? `${q.bestScorePct}%` : q.activeAttempt ? 'Resume →' : 'Start →'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* B. THREE MAJOR EXAMINATIONS (EXACTLY 3 × 180 min) */}
      <section className="space-y-3" aria-label="Three Major Examinations">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-[#100820] dark:text-white flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-[#582090] dark:text-[#c878f8]" />
              B. Three Formal Major Examinations (180 Minutes Each)
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#b8b8b8]">
              <strong>Sunday 10:00 AM – 1:00 PM IST (3 Hours)</strong> · Full-screen CBT, live candidate webcam, save-on-leave &amp; resume · 20% weight
            </p>
          </div>
          <span className="text-xs font-bold tabular-nums text-[#582090] dark:text-[#c878f8]">
            Weighted: {data.gradebook.examsWeighted}/20
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#2c2044] border-y border-slate-200 dark:border-[#2c2044]">
          {data.majorExams.map((ex) => (
            <div
              key={ex.examType}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-1.5"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-black uppercase tracking-wider">
                  <span className="text-[#582090] dark:text-[#c878f8]">{ex.code} · After Week {ex.afterWeek}</span>
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-[#b8b8b8] tabular-nums">
                    <Clock size={11} /> 180 min
                  </span>
                  <span className={
                    !ex.enforceSundayWindow || ex.sundayWindow?.isOpen
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }>
                    {!ex.enforceSundayWindow
                      ? '· Open (Admin Override)'
                      : ex.sundayWindow?.isOpen
                      ? '· LIVE NOW'
                      : '· Sun 10 AM–1 PM IST'}
                  </span>
                </div>
                <h4 className="text-sm font-black text-[#100820] dark:text-white">{ex.title}</h4>
                <p className="text-xs text-slate-600 dark:text-[#b8b8b8]">
                  {ex.coverageLabel}
                  {ex.enforceSundayWindow && !ex.sundayWindow?.isOpen && ex.sundayWindow?.nextWindowStart
                    ? ` · Next slot: ${formatIstDateTime(ex.sundayWindow.nextWindowStart)}`
                    : ''}
                  {ex.scheduledDate ? ` · Due ${formatIstDate(ex.scheduledDate)}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-bold tabular-nums text-slate-600 dark:text-[#b8b8b8]">
                  {ex.passed ? `Passed (${ex.bestScorePct}%)` : ex.bestScorePct != null ? `Best ${ex.bestScorePct}%` : ex.attemptsCount > 0 ? 'Pending grade' : '100 marks'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    requestFullScreenNow();
                    setActiveExam(ex);
                  }}
                  style={{ background: '#582090', color: '#ffffff' }}
                  className="mvx-badge-white inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                >
                  <Lock size={12} />
                  {ex.activeAttempt ? 'Resume Exam' : ex.attemptsCount > 0 ? 'View / Retry' : 'Enter Exam'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <ProctoredQuizModal
        quiz={activeQuiz}
        onClose={() => setActiveQuiz(null)}
        onUpdated={() => void load()}
      />
      <MajorExamModal
        exam={activeExam}
        onClose={() => setActiveExam(null)}
        onUpdated={() => void load()}
      />
    </div>
  );
}
