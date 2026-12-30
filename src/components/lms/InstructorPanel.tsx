import React, { useEffect, useState } from 'react';
import {
  Users,
  Download,
  Eye,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  GraduationCap,
  Calendar,
  CreditCard,
} from 'lucide-react';
import {
  ASSIGNMENT_STATUS_CLASSES,
  ASSIGNMENT_STATUS_LABELS,
  type AssignmentConfig,
  type AssignmentStatus,
  type ExamConfig,
  type InstructorExamAttemptRow,
  type InstructorLearnerRow,
  type InstructorSubmissionRow,
  type PaymentRecord,
} from './LmsTypes';

const PdfViewerModal = React.lazy(() => import('./PdfViewerModal'));

interface OverviewData {
  learners: InstructorLearnerRow[];
  submissions: InstructorSubmissionRow[];
  examAttempts: InstructorExamAttemptRow[];
  payments: PaymentRecord[];
  assignmentConfigs: Record<number, AssignmentConfig>;
  examConfigs: Record<'midterm' | 'final', ExamConfig>;
}

export default function InstructorPanel() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<'learners' | 'submissions' | 'exams' | 'payments' | 'settings'>('learners');
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, { status: AssignmentStatus; marks: string; feedback: string }>>({});
  const [examDrafts, setExamDrafts] = useState<Record<string, { score: string; feedback: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{ url: string; name: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/lms/instructor/overview', { credentials: 'include' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not load instructor dashboard.');
        return;
      }
      setData(json);
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2500);
  };

  const handleReviewSubmit = async (sub: InstructorSubmissionRow) => {
    const draft = reviewDrafts[sub.id] || {
      status: sub.status,
      marks: sub.marks != null ? String(sub.marks) : '',
      feedback: sub.feedback || '',
    };
    setSavingId(sub.id);
    try {
      const res = await fetch(`/api/lms/instructor/submissions/${sub.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          status: draft.status,
          marks: draft.marks !== '' ? Number(draft.marks) : null,
          feedback: draft.feedback,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Review failed.');
        return;
      }
      setData(json.overview);
      flash('Submission review saved.');
    } finally {
      setSavingId(null);
    }
  };

  const handleGradeExam = async (att: InstructorExamAttemptRow) => {
    const draft = examDrafts[att.id] || {
      score: att.subjectiveScore != null ? String(att.subjectiveScore) : '',
      feedback: att.feedback || '',
    };
    setSavingId(att.id);
    try {
      const res = await fetch(`/api/lms/instructor/exams/${att.id}/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          subjectiveScore: Number(draft.score || 0),
          feedback: draft.feedback,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Exam grading failed.');
        return;
      }
      setData(json.overview);
      flash('Examination score saved.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeadlineSave = async (week: number, deadline: string) => {
    setSavingId(`dl-${week}`);
    try {
      const res = await fetch(`/api/lms/instructor/assignments/${week}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ deadline: deadline || null }),
      });
      if (res.ok) {
        setData(await res.json());
        flash(`Week ${week} deadline updated.`);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleExamCfgSave = async (examType: 'midterm' | 'final', patch: Partial<ExamConfig>) => {
    setSavingId(`ec-${examType}`);
    try {
      const res = await fetch(`/api/lms/instructor/exams/${examType}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        setData(await res.json());
        flash('Examination policy saved.');
      }
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm font-bold text-slate-500">Loading instructor panel...</div>;
  }
  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
        {error || 'Instructor access required.'}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-200/75 dark:border-[#582090]/25 bg-white dark:bg-[#090b16] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'learners', label: `Learners (${data.learners.length})`, Icon: Users },
            { id: 'payments', label: `Payments (${data.payments?.length ?? 0})`, Icon: CreditCard },
            { id: 'submissions', label: `Submissions (${data.submissions.length})`, Icon: FileText },
            { id: 'exams', label: `Exams (${data.examAttempts.length})`, Icon: GraduationCap },
            { id: 'settings', label: 'Deadlines & Policy', Icon: Calendar },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id as any)}
              style={
                section === id
                  ? { background: '#582090', color: '#ffffff' }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                section === id
                  ? 'mvx-badge-white border-transparent'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        <a
          href="/api/lms/instructor/export"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200"
        >
          <Download size={13} />
          Export CSV
        </a>
      </div>

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200">
          <CheckCircle2 size={14} />
          {toast}
        </div>
      )}

      {section === 'learners' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Learner</th>
                <th className="px-4 py-3">Enrollment</th>
                <th className="px-4 py-3">Payment / Receipt</th>
                <th className="px-4 py-3">Lessons</th>
                <th className="px-4 py-3">Assignments</th>
                <th className="px-4 py-3">Mid-Term</th>
                <th className="px-4 py-3">Final Exam</th>
                <th className="px-4 py-3">Capstone</th>
                <th className="px-4 py-3">Overall</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {data.learners.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-950 dark:text-white">{l.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{l.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    {l.enrolled ? (
                      <div>
                        <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-950/40 dark:text-emerald-300">
                          Enrolled
                        </span>
                        {l.enrolledAt && (
                          <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {new Date(l.enrolledAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-400">
                        Not Enrolled
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {l.receipt ? (
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {l.amountPaidInr != null ? `₹${l.amountPaidInr.toLocaleString('en-IN')}` : 'Paid'}
                        </p>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">{l.receipt}</p>
                      </div>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{l.completedLessons}</td>
                  <td className="px-4 py-3 tabular-nums">{l.submittedAssignments} / 12</td>
                  <td className="px-4 py-3 tabular-nums">{l.midtermBestPct != null ? `${l.midtermBestPct}%` : '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{l.finalBestPct != null ? `${l.finalBestPct}%` : '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${ASSIGNMENT_STATUS_CLASSES[l.capstoneStatus]}`}>
                      {ASSIGNMENT_STATUS_LABELS[l.capstoneStatus]}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-black tabular-nums">{l.overallWeighted}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'payments' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] shadow-sm">
          {!data.payments || data.payments.length === 0 ? (
            <div className="p-10 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
              No payment transactions recorded yet.
            </div>
          ) : (
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Method / Gateway</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {data.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold tabular-nums text-slate-950 dark:text-white">{p.receipt}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-950 dark:text-white">{p.billingName}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.billingEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{p.courseTitle}</td>
                    <td className="px-4 py-3 uppercase text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {p.method || '—'} · {p.gateway}
                    </td>
                    <td className="px-4 py-3 font-black tabular-nums">₹{p.amountInr.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          p.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : p.status === 'failed'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(p.paidAt || p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {section === 'submissions' && (
        <div className="space-y-4">
          {data.submissions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-8 text-center text-xs text-slate-500">
              No assignment submissions yet.
            </div>
          ) : (
            data.submissions.map((sub) => {
              const draft = reviewDrafts[sub.id] || {
                status: sub.status,
                marks: sub.marks != null ? String(sub.marks) : '',
                feedback: sub.feedback || '',
              };
              return (
                <div key={sub.id} className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 space-y-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-slate-950 dark:text-white">
                        Week {sub.week} · {sub.learnerName} ({sub.learnerEmail})
                      </p>
                      <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-[#582090] dark:text-[#d8b4fe] mt-1">
                        {sub.githubUrl && (
                          <a href={sub.githubUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            GitHub Repo
                          </a>
                        )}
                        {sub.demoUrl && (
                          <a href={sub.demoUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            Live Demo
                          </a>
                        )}
                        {sub.fileUrl && (
                          <>
                            {/\.pdf$/i.test(sub.fileName || '') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewPdf({
                                    url: sub.fileUrl!,
                                    name: sub.fileName || 'submission.pdf',
                                  })
                                }
                                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                              >
                                <Eye size={12} />
                                Preview PDF
                              </button>
                            )}
                            <a href={sub.fileUrl} className="hover:underline">
                              Download {sub.fileName}
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase ${ASSIGNMENT_STATUS_CLASSES[sub.status]}`}>
                      {ASSIGNMENT_STATUS_LABELS[sub.status]}
                    </span>
                  </div>
                  {sub.notes && (
                    <p className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3 text-xs text-slate-700 dark:text-slate-200">
                      {sub.notes}
                    </p>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setReviewDrafts((p) => ({ ...p, [sub.id]: { ...draft, status: e.target.value as AssignmentStatus } }))
                      }
                      className="md:col-span-3 mvx-auth-input rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                    >
                      {Object.entries(ASSIGNMENT_STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      placeholder="Marks / 100"
                      value={draft.marks}
                      onChange={(e) =>
                        setReviewDrafts((p) => ({ ...p, [sub.id]: { ...draft, marks: e.target.value } }))
                      }
                      className="md:col-span-2 mvx-auth-input rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Written feedback..."
                      value={draft.feedback}
                      onChange={(e) =>
                        setReviewDrafts((p) => ({ ...p, [sub.id]: { ...draft, feedback: e.target.value } }))
                      }
                      className="md:col-span-5 mvx-auth-input rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={savingId === sub.id}
                      onClick={() => handleReviewSubmit(sub)}
                      style={{ background: '#582090', color: '#ffffff' }}
                      className="md:col-span-2 mvx-badge-white rounded-xl px-3 py-2 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
                    >
                      {savingId === sub.id ? <Loader2 size={13} className="animate-spin mx-auto" /> : 'Save'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {section === 'exams' && (
        <div className="space-y-4">
          {data.examAttempts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-8 text-center text-xs text-slate-500">
              No examination attempts yet.
            </div>
          ) : (
            data.examAttempts.map((att) => {
              const draft = examDrafts[att.id] || {
                score: att.subjectiveScore != null ? String(att.subjectiveScore) : '',
                feedback: att.feedback || '',
              };
              return (
                <div key={att.id} className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 space-y-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-black text-slate-950 dark:text-white">
                      {att.examType === 'midterm' ? 'Mid-Term' : 'Final Exam'} · Attempt #{att.attemptNumber} · {att.learnerName}
                    </p>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      Objective: {att.objectiveScore}/{att.objectiveMax} · Practical: {att.subjectiveScore ?? 'Pending'}/{att.subjectiveMax}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                    <input
                      type="number"
                      min={0}
                      max={att.subjectiveMax}
                      placeholder={`Practical / ${att.subjectiveMax}`}
                      value={draft.score}
                      onChange={(e) => setExamDrafts((p) => ({ ...p, [att.id]: { ...draft, score: e.target.value } }))}
                      className="md:col-span-3 mvx-auth-input rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Evaluation feedback..."
                      value={draft.feedback}
                      onChange={(e) => setExamDrafts((p) => ({ ...p, [att.id]: { ...draft, feedback: e.target.value } }))}
                      className="md:col-span-7 mvx-auth-input rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={savingId === att.id}
                      onClick={() => handleGradeExam(att)}
                      style={{ background: '#059669', color: '#ffffff' }}
                      className="md:col-span-2 mvx-badge-white rounded-xl px-3 py-2 text-xs font-black uppercase cursor-pointer"
                    >
                      Grade
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {section === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 space-y-3 shadow-sm">
            <h3 className="text-sm font-black text-slate-950 dark:text-white">Weekly Assignment Deadlines</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => {
                const cfg = data.assignmentConfigs[w];
                return (
                  <div key={w} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold w-16">Week {w}</span>
                    <input
                      type="date"
                      defaultValue={cfg?.deadline ? cfg.deadline.slice(0, 10) : ''}
                      onBlur={(e) => handleDeadlineSave(w, e.target.value)}
                      className="mvx-auth-input flex-1 rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            {(['midterm', 'final'] as const).map((t) => {
              const cfg = data.examConfigs[t];
              return (
                <div key={t} className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-5 space-y-3 shadow-sm">
                  <h3 className="text-sm font-black text-slate-950 dark:text-white">
                    {t === 'midterm' ? 'Mid-Term Exam Policy' : 'Final Exam Policy'}
                  </h3>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Minutes</span>
                      <input
                        type="number"
                        defaultValue={cfg.durationMinutes}
                        onBlur={(e) => handleExamCfgSave(t, { durationMinutes: Number(e.target.value) })}
                        className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 py-1.5"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Pass %</span>
                      <input
                        type="number"
                        defaultValue={cfg.passingScore}
                        onBlur={(e) => handleExamCfgSave(t, { passingScore: Number(e.target.value) })}
                        className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 py-1.5"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Max Retakes</span>
                      <input
                        type="number"
                        defaultValue={cfg.maxAttempts}
                        onBlur={(e) => handleExamCfgSave(t, { maxAttempts: Number(e.target.value) })}
                        className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 py-1.5"
                      />
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <AlertCircle size={11} /> Changes apply immediately upon leaving each field.
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {previewPdf && (
        <React.Suspense fallback={null}>
          <PdfViewerModal
            fileUrl={previewPdf.url}
            fileName={previewPdf.name}
            onClose={() => setPreviewPdf(null)}
          />
        </React.Suspense>
      )}
    </div>
  );
}
