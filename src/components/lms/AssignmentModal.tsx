import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Github,
  Globe,
  Download,
  Eye,
  Calendar,
  FileText,
  Send,
  Save,
} from 'lucide-react';
import type { CourseWeek } from '../../data/aiCourses';
import {
  ASSIGNMENT_STATUS_CLASSES,
  ASSIGNMENT_STATUS_LABELS,
  type AssignmentConfig,
  type LmsStatePayload,
  type SubmissionRecord,
} from './LmsTypes';
import { formatIstDateTime, type WeeklyScheduleSlot } from '../../utils/lmsSchedule';

const PdfViewerModal = React.lazy(() => import('./PdfViewerModal'));
const UppyUploader = React.lazy(() => import('./UppyUploader'));

interface AssignmentModalProps {
  weekDef: CourseWeek | null;
  submission?: SubmissionRecord;
  config?: AssignmentConfig;
  cohortScheduleSlot?: WeeklyScheduleSlot;
  locked?: boolean;
  onClose: () => void;
  onSaved: (nextState: LmsStatePayload) => void;
}

export default function AssignmentModal({
  weekDef,
  submission,
  config,
  cohortScheduleSlot,
  locked = false,
  onClose,
  onSaved,
}: AssignmentModalProps) {
  const [notes, setNotes] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);
  const [uploadResetKey, setUploadResetKey] = useState(0);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const [busy, setBusy] = useState<'draft' | 'submit' | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncTheme = () => setIsDark(document.documentElement.classList.contains('dark'));
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!weekDef) return;
    setNotes(submission?.notes || '');
    setGithubUrl(submission?.githubUrl || '');
    setDemoUrl(submission?.demoUrl || '');
    setFileName(null);
    setFileDataUrl(null);
    setUploadResetKey((k) => k + 1);
    setError(null);
    setMsg(null);
  }, [weekDef, submission]);

  if (typeof document === 'undefined') return null;

  const effectiveDeadline = config?.deadline
    ? new Date(config.deadline)
    : cohortScheduleSlot?.deadlineAt || null;
  const isPastDue = Boolean(effectiveDeadline && Date.now() > effectiveDeadline.getTime());
  const isAutoZero = Boolean(
    submission?.marks === 0 && (submission?.feedback || '').includes('Automatically marked 0')
  );
  const isReadOnly = locked || isPastDue;

  const handleSave = async (mode: 'draft' | 'submit') => {
    if (!weekDef || isReadOnly) return;
    setError(null);
    setMsg(null);
    setBusy(mode);
    try {
      const res = await fetch(`/api/lms/assignments/${weekDef.week}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          mode,
          notes,
          githubUrl,
          demoUrl,
          ...(fileName && fileDataUrl ? { fileName, fileDataUrl } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.state) onSaved(data.state);
        setError(data?.error || 'Could not save assignment.');
        return;
      }
      onSaved(data);
      setFileName(null);
      setFileDataUrl(null);
      setUploadResetKey((k) => k + 1);
      setMsg(mode === 'submit' ? 'Assignment submitted for instructor evaluation.' : 'Draft saved.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const status = submission?.status || 'not_started';

  return createPortal(
    <AnimatePresence>
      {weekDef && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="mvx-modal-scrim fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Week ${weekDef.week} Assignment`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="mvx-solid-modal mvx-no-tilt flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-white/10 p-4 sm:p-5">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-[0.18em] text-[#582090] dark:text-[#d8b4fe]">
                    Week {weekDef.week} Assignment{weekDef.assignment.isCapstone ? ' · Final Capstone' : ''}
                  </span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                    isAutoZero || (isPastDue && !submission?.submittedAt)
                      ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200'
                      : ASSIGNMENT_STATUS_CLASSES[status]
                  }`}>
                    {isAutoZero || (isPastDue && !submission?.submittedAt)
                      ? '0 Marked'
                      : ASSIGNMENT_STATUS_LABELS[status]}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white leading-snug">
                  {weekDef.assignment.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close assignment dialog"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-slate-200 dark:border-[#2c2044] pb-3 text-xs font-semibold text-slate-600 dark:text-[#b8b8b8]">
                <span className="inline-flex items-center gap-1.5">
                  <FileText size={13} className="text-[#582090] dark:text-[#c878f8]" />
                  <strong className="text-[#100820] dark:text-white">Max Marks:</strong> {submission?.maxMarks ?? weekDef.assignment.maxMarks}
                </span>
                {cohortScheduleSlot && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={13} className="text-[#582090] dark:text-[#c878f8]" />
                    <strong className="text-[#100820] dark:text-white">Delivered:</strong> {formatIstDateTime(cohortScheduleSlot.releaseAt)}
                  </span>
                )}
                {(config?.deadline || cohortScheduleSlot) && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={13} className="text-amber-600 dark:text-amber-400" />
                    <strong className="text-[#100820] dark:text-white">Due:</strong>{' '}
                    {formatIstDateTime(
                      config?.deadline ? new Date(config.deadline) : cohortScheduleSlot!.deadlineAt
                    )}
                  </span>
                )}
                {submission?.marks != null && (
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    <CheckCircle2 size={13} />
                    Score: {submission.marks} / {submission.maxMarks}
                  </span>
                )}
              </div>

              <p className="text-sm text-[#100820] dark:text-slate-100 leading-relaxed">
                {config?.customInstructions || weekDef.assignment.summary}
              </p>

              {submission?.feedback && (
                <div className="border-l-4 border-[#582090] dark:border-[#c878f8] pl-3.5 py-1 space-y-0.5">
                  <p className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">
                    Instructor Feedback
                  </p>
                  <p className="text-xs sm:text-sm text-[#100820] dark:text-slate-100 leading-relaxed">
                    {submission.feedback}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 border-t border-slate-200 dark:border-[#2c2044] pt-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8] border-b border-slate-100 dark:border-[#2c2044] pb-1">
                    Required Tasks
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                    {weekDef.assignment.tasks.map((t, i) => (
                      <li key={t} className="flex items-start gap-2">
                        <span className="font-black text-[#582090] dark:text-[#c878f8] tabular-nums">{i + 1}.</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8] border-b border-slate-100 dark:border-[#2c2044] pb-1">
                    Submission Checklist
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                    {weekDef.assignment.submissionRequirements.map((r) => (
                      <li key={r} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Submission Form */}
              <div className="space-y-4 border-t border-slate-200/80 dark:border-white/10 pt-4">
                <h3 className="text-sm font-black text-slate-950 dark:text-white">
                  Your Submission
                </h3>

                {isPastDue && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>
                      {isAutoZero || !submission?.submittedAt
                        ? 'Deadline passed (Sunday 11:59 PM IST) — 0 Marked. No submissions are allowed after the deadline.'
                        : 'Submission window closed — the Sunday 11:59 PM IST deadline has passed.'}
                    </span>
                  </div>
                )}

                {error && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                {msg && (
                  <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                    <span>{msg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      <Github size={13} />
                      GitHub Repository URL
                    </label>
                    <input
                      type="url"
                      disabled={isReadOnly}
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/username/project"
                      className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      <Globe size={13} />
                      Live Demo / Video URL
                    </label>
                    <input
                      type="url"
                      disabled={isReadOnly}
                      value={demoUrl}
                      onChange={(e) => setDemoUrl(e.target.value)}
                      placeholder="https://your-app.example.com"
                      className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Submission Notes / Solution Summary
                  </label>
                  <textarea
                    rows={4}
                    disabled={isReadOnly}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Summarize your architecture, design choices, testing evidence, and instructions to run your project..."
                    className="mvx-auth-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm resize-y disabled:opacity-60"
                  />
                </div>

                {/* Upload Attachment via Uppy */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        Attachment Upload (PDF, ZIP, or Source Code)
                      </p>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {fileName
                          ? `Ready to upload: ${fileName}`
                          : submission?.fileName
                          ? `Currently saved: ${submission.fileName}`
                          : 'Drag & drop or browse a file below (max 2 MB)'}
                      </p>
                    </div>
                    {submission?.fileUrl && (
                      <div className="flex items-center gap-2">
                        {/\.pdf$/i.test(submission.fileName || '') && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewPdf({
                                url: submission.fileUrl!,
                                name: submission.fileName || 'submission.pdf',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-purple-300 dark:border-purple-400/40 bg-purple-50 dark:bg-purple-500/15 px-3 py-1.5 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] cursor-pointer"
                          >
                            <Eye size={13} />
                            Preview PDF
                          </button>
                        )}
                        <a
                          href={submission.fileUrl}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                        >
                          <Download size={13} />
                          Download
                        </a>
                      </div>
                    )}
                  </div>

                  {!isReadOnly && (
                    <React.Suspense
                      fallback={
                        <div className="flex h-[195px] items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-white/15 text-xs text-slate-500">
                          Loading Uppy uploader...
                        </div>
                      }
                    >
                      <UppyUploader
                        disabled={busy !== null}
                        theme={isDark ? 'dark' : 'light'}
                        resetKey={uploadResetKey}
                        onFileReady={({ fileName: nextName, fileDataUrl: nextData }) => {
                          setFileName(nextName);
                          setFileDataUrl(nextData);
                          setError(null);
                        }}
                        onFileClear={() => {
                          setFileName(null);
                          setFileDataUrl(null);
                        }}
                        onError={(message) => setError(message)}
                      />
                    </React.Suspense>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-white/10 p-4 bg-slate-50/70 dark:bg-[#070a14]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 dark:border-white/15 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Close
              </button>

              {!isReadOnly && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => handleSave('draft')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-purple-300 dark:border-purple-400/40 bg-purple-50 dark:bg-purple-500/15 px-4 py-2 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] disabled:opacity-60 cursor-pointer"
                  >
                    {busy === 'draft' ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => handleSave('submit')}
                    style={{ background: '#582090', color: '#ffffff' }}
                    className="mvx-badge-white inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black uppercase tracking-wider shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    {busy === 'submit' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    Submit Assignment
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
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
    </AnimatePresence>,
    document.body
  );
}
