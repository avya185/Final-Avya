import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Download,
  Github,
  Globe,
  Loader2,
  Save,
  Send,
  X,
} from 'lucide-react';
import type { MajorProjectSpec } from '../../data/projectsData';
import { formatIstDateTime } from '../../utils/lmsSchedule';

const UppyUploader = React.lazy(() => import('./UppyUploader'));

export interface V2ProjectItem extends MajorProjectSpec {
  releaseAt: string | null;
  deadlineAt: string | null;
  isPastDue: boolean;
  submission: {
    id: string;
    status: string;
    notes: string;
    githubUrl: string;
    deployUrl: string;
    demoUrl: string;
    fileName: string | null;
    fileUrl: string | null;
    marks: number | null;
    maxMarks: number;
    feedback: string | null;
    submittedAt: string | null;
  } | null;
}

export default function ProjectDetailModal({
  project,
  onClose,
  onSaved,
}: {
  project: V2ProjectItem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [notes, setNotes] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [deployUrl, setDeployUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);
  const [uploadResetKey, setUploadResetKey] = useState(0);
  const [busy, setBusy] = useState<'draft' | 'submit' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (!project) return;
    setNotes(project.submission?.notes || '');
    setGithubUrl(project.submission?.githubUrl || '');
    setDeployUrl(project.submission?.deployUrl || '');
    setDemoUrl(project.submission?.demoUrl || '');
    setFileName(null);
    setFileDataUrl(null);
    setUploadResetKey((k) => k + 1);
    setError(null);
    setMsg(null);
    setIsDark(document.documentElement.classList.contains('dark'));
  }, [project]);

  if (!project || typeof document === 'undefined') return null;

  const isZeroMissed =
    project.isPastDue &&
    (!project.submission?.submittedAt ||
      (project.submission.marks === 0 && (project.submission.feedback || '').includes('Automatically marked 0')));
  const locked = project.isPastDue;

  const handleSave = async (mode: 'draft' | 'submit') => {
    if (locked) return;
    setBusy(mode);
    setError(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/lms/v2/projects/${project.id}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          mode,
          notes,
          githubUrl,
          deployUrl,
          demoUrl,
          ...(fileName && fileDataUrl ? { fileName, fileDataUrl } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not save project.');
        return;
      }
      setFileName(null);
      setFileDataUrl(null);
      setUploadResetKey((k) => k + 1);
      setMsg(mode === 'submit' ? `Project ${project.code} submitted for instructor evaluation.` : 'Draft saved.');
      onSaved();
    } catch {
      setError('Network error saving project.');
    } finally {
      setBusy(null);
    }
  };

  return createPortal(
    <div
      className="mvx-modal-scrim fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Project ${project.code}: ${project.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mvx-solid-modal mvx-no-tilt flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#dfd8ec] dark:border-[#2c2044] px-5 sm:px-6 py-4 bg-[#f7f5fb] dark:bg-[#181028]">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-black uppercase tracking-[0.14em] text-[#582090] dark:text-[#c878f8]">
              <span>Major Project {project.code} · {project.weeksLabel}{project.isFinalCapstone ? ' · Final Capstone' : ''}</span>
              {isZeroMissed && (
                <span className="rounded-full bg-rose-100 dark:bg-rose-950/50 px-2 py-0.5 text-rose-700 dark:text-rose-200">
                  0 Marked
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#100820] dark:text-white leading-snug">
              {project.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#dfd8ec] dark:border-[#2c2044] text-[#100820] dark:text-slate-200 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5 text-xs">
          {/* Flat inline metadata strip (no pill soup) */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-slate-200 dark:border-[#2c2044] pb-3.5 text-xs font-semibold text-slate-600 dark:text-[#b8b8b8]">
            <span><strong className="text-[#100820] dark:text-white">Max Marks:</strong> {project.maxMarks}</span>
            {project.releaseAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar size={12} className="text-[#582090] dark:text-[#c878f8]" />
                <strong className="text-[#100820] dark:text-white">Opens:</strong> {formatIstDateTime(project.releaseAt)}
              </span>
            )}
            {project.deadlineAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar size={12} className="text-amber-600 dark:text-amber-400" />
                <strong className="text-[#100820] dark:text-white">Due:</strong> {formatIstDateTime(project.deadlineAt)}
              </span>
            )}
            {project.submission?.marks != null && (
              <span className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                Score: {project.submission.marks} / {project.maxMarks}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm text-[#100820] dark:text-slate-100 leading-relaxed">{project.problemStatement}</p>
            <p className="text-slate-600 dark:text-[#b8b8b8]"><strong>Use Case:</strong> {project.useCase}</p>
          </div>

          {project.submission?.feedback && (
            <div className="border-l-4 border-[#582090] dark:border-[#c878f8] pl-3.5 py-1 space-y-0.5">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8]">Instructor Feedback</p>
              <p className="text-[#100820] dark:text-slate-100">{project.submission.feedback}</p>
            </div>
          )}

          {/* Flat 2-column specs (ZERO nested card boxes!) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 border-t border-slate-200 dark:border-[#2c2044] pt-5">
            {[
              { heading: 'Objectives', items: project.objectives },
              { heading: 'Functional Requirements', items: project.functionalRequirements },
              { heading: 'Technical Specifications', items: project.technicalSpecs },
              { heading: 'Non-Functional & Security', items: project.nonFunctionalRequirements },
              { heading: 'Test Cases', items: project.testCases },
              { heading: 'Submission Checklist', items: project.submissionRequirements },
            ].map((block) => (
              <div key={block.heading} className="space-y-2">
                <p className="text-[10.5px] font-black uppercase tracking-wider text-[#582090] dark:text-[#c878f8] border-b border-slate-100 dark:border-[#2c2044] pb-1">
                  {block.heading}
                </p>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-200">
                  {block.items.map((it) => (
                    <li key={it} className="flex items-start gap-2">
                      <CheckCircle2 size={12} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-600 dark:text-[#b8b8b8] border-t border-slate-200 dark:border-[#2c2044] pt-3.5">
            <strong className="text-[#100820] dark:text-white">Technologies:</strong>{' '}
            {project.technologies.join(' · ')}
          </p>

          {/* Submission Form */}
          <div className="space-y-4 border-t border-slate-200 dark:border-white/10 pt-4">
            <h3 className="text-sm font-black text-slate-950 dark:text-white">Submit Project {project.code}</h3>

            {locked && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-700 dark:bg-rose-950/40 dark:text-rose-200 font-semibold">
                <AlertCircle size={14} />
                {isZeroMissed ? 'Deadline passed (Sunday 11:59 PM IST) — 0 Marked. Submissions closed.' : 'Submission window closed.'}
              </div>
            )}
            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-700 dark:bg-rose-950/40 dark:text-rose-200 font-semibold">
                <AlertCircle size={14} /> {error}
              </div>
            )}
            {msg && (
              <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 font-semibold">
                <CheckCircle2 size={14} /> {msg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="mb-1 flex items-center gap-1 font-bold"><Github size={12} /> GitHub Repository</label>
                <input disabled={locked} type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs disabled:opacity-60" />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 font-bold"><Globe size={12} /> Live Deployment URL</label>
                <input disabled={locked} type="url" value={deployUrl} onChange={(e) => setDeployUrl(e.target.value)} placeholder="https://app.example.com" className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs disabled:opacity-60" />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 font-bold"><Globe size={12} /> Demo / Presentation</label>
                <input disabled={locked} type="url" value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} placeholder="https://..." className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs disabled:opacity-60" />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold">Architecture &amp; Technical Summary</label>
              <textarea disabled={locked} rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe architecture, test results, security checks, and deployment notes..." className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs resize-y disabled:opacity-60" />
            </div>

            {project.submission?.fileUrl && (
              <a href={project.submission.fileUrl} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-3 py-1.5 font-bold">
                <Download size={13} /> Download Saved File: {project.submission.fileName}
              </a>
            )}

            {!locked && (
              <React.Suspense fallback={<div className="p-6 text-center text-slate-500">Loading uploader...</div>}>
                <UppyUploader
                  disabled={busy !== null}
                  theme={isDark ? 'dark' : 'light'}
                  resetKey={uploadResetKey}
                  onFileReady={({ fileName: n, fileDataUrl: d }) => {
                    setFileName(n);
                    setFileDataUrl(d);
                    setError(null);
                  }}
                  onFileClear={() => {
                    setFileName(null);
                    setFileDataUrl(null);
                  }}
                  onError={(m) => setError(m)}
                />
              </React.Suspense>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-white/10 p-4 bg-slate-50 dark:bg-[#070a14]">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 dark:border-white/15 px-4 py-2 text-xs font-bold cursor-pointer">
            Close
          </button>
          {!locked && (
            <div className="flex items-center gap-2">
              <button type="button" disabled={busy !== null} onClick={() => handleSave('draft')} className="inline-flex items-center gap-1.5 rounded-xl border border-purple-300 dark:border-purple-400/40 px-4 py-2 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] cursor-pointer">
                {busy === 'draft' ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Save Draft
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handleSave('submit')}
                style={{ background: '#582090', color: '#ffffff' }}
                className="mvx-badge-white inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {busy === 'submit' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                Submit Project
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
