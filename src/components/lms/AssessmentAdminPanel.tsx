import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FolderGit2,
  Loader2,
  Plus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export default function AssessmentAdminPanel() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [section, setSection] = useState<'quizzes' | 'exams' | 'incidents' | 'projects'>('quizzes');

  // Add custom question form
  const [qWeek, setQWeek] = useState(1);
  const [qKind, setQKind] = useState<'mcq' | 'numerical'>('mcq');
  const [qTopic, setQTopic] = useState('Architecture');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qCorrectVal, setQCorrectVal] = useState('');
  const [qTolerance, setQTolerance] = useState('0.01');
  const [qUnit, setQUnit] = useState('');
  const [qExp, setQExp] = useState('');

  // Grading drafts
  const [examScores, setExamScores] = useState<Record<string, { score: string; feedback: string }>>({});
  const [projDrafts, setProjDrafts] = useState<Record<string, { status: string; marks: string; feedback: string }>>({});

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/lms/v2/admin/overview', { credentials: 'include' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not load assessment controls.');
        return;
      }
      setData(json);
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateQuizConfig = async (cfg: any, patch: Record<string, any>) => {
    const res = await fetch(`/api/lms/v2/admin/quizzes/${cfg.week}/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        durationMinutes: patch.durationMinutes ?? cfg.duration_minutes,
        passingScore: patch.passingScore ?? cfg.passing_score,
        requireCamera: patch.requireCamera ?? Boolean(cfg.require_camera),
        requireFullscreen: patch.requireFullscreen ?? Boolean(cfg.require_fullscreen),
      }),
    });
    if (res.ok) {
      flash(`Week ${cfg.week} quiz settings updated.`);
      void load();
    } else setError('Could not update quiz configuration.');
  };

  const addCustomQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch(`/api/lms/v2/admin/quizzes/${qWeek}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        kind: qKind,
        topic: qTopic,
        prompt: qPrompt,
        options: qKind === 'mcq' ? qOpts : undefined,
        correctIndex: qKind === 'mcq' ? qCorrectIdx : undefined,
        correctValue: qKind === 'numerical' ? Number(qCorrectVal) : undefined,
        tolerance: qKind === 'numerical' ? Number(qTolerance) : undefined,
        unit: qKind === 'numerical' ? qUnit : undefined,
        explanation: qExp,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json?.error || 'Could not add question.');
      return;
    }
    setQPrompt('');
    setQOpts(['', '', '', '']);
    setQCorrectVal('');
    setQExp('');
    flash(`Custom ${qKind.toUpperCase()} question added to Week ${qWeek}.`);
    void load();
  };

  const updateExamConfig = async (cfg: any, patch: Record<string, any>) => {
    const res = await fetch(`/api/lms/v2/admin/exams/${cfg.exam_type}/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        passingScore: patch.passingScore ?? cfg.passing_score,
        maxAttempts: patch.maxAttempts ?? cfg.max_attempts,
        scheduledDate: patch.scheduledDate !== undefined ? patch.scheduledDate : cfg.scheduled_date,
        requireCamera: patch.requireCamera ?? Boolean(cfg.require_camera),
        requireFullscreen: patch.requireFullscreen ?? Boolean(cfg.require_fullscreen),
        requireSeb: patch.requireSeb ?? Boolean(cfg.require_seb),
        enforceSundayWindow: patch.enforceSundayWindow ?? (cfg.enforce_sunday_window == null ? true : Boolean(cfg.enforce_sunday_window)),
        maxFocusWarnings: patch.maxFocusWarnings ?? cfg.max_focus_warnings,
      }),
    });
    if (res.ok) {
      flash(`${cfg.title} configuration saved (180 min locked).`);
      void load();
    } else setError('Could not update exam configuration.');
  };

  if (loading && !data) {
    return (
      <div className="p-10 text-center text-xs font-semibold text-slate-500">
        <Loader2 size={18} className="mx-auto mb-2 animate-spin text-purple-600" />
        Loading assessment &amp; proctoring controls...
      </div>
    );
  }

  if (!data) {
    return <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">{error || 'Unavailable.'}</div>;
  }

  return (
    <div className="space-y-4">
      {/* Validation Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-center">
        {[
          { label: 'Weekly Quizzes', val: `${data.bankCounts.totalWeeks}` },
          { label: 'MCQs (Bank)', val: `${data.bankCounts.totalMcq}` },
          { label: 'Numerical (Bank)', val: `${data.bankCounts.totalNum}` },
          { label: 'Total Qs', val: `${data.bankCounts.totalQuestions}` },
          { label: 'Major Exams', val: '3 × 180m' },
          { label: 'Major Projects', val: '6' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{k.label}</p>
            <p className="mt-0.5 text-lg font-black text-slate-950 dark:text-white tabular-nums">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'quizzes', label: '12 Weekly Quizzes', Icon: ClipboardCheck },
          { id: 'exams', label: '3 Major Exams (180m)', Icon: Clock },
          { id: 'incidents', label: `Incidents (${data.incidents.length})`, Icon: ShieldAlert },
          { id: 'projects', label: `6 Projects (${data.projectSubmissions.length})`, Icon: FolderGit2 },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id as any)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
              section === id
                ? 'border-[#582090] bg-[#582090] text-white'
                : 'border-slate-200 dark:border-white/15 bg-white dark:bg-[#0c1020] text-slate-700 dark:text-slate-200'
            }`}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {toast && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 flex items-center gap-1.5"><CheckCircle2 size={14} /> {toast}</div>}
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 flex items-center gap-1.5"><AlertCircle size={14} /> {error}</div>}

      {/* WEEKLY QUIZZES */}
      {section === 'quizzes' && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020]">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Week</th>
                  <th className="px-4 py-2.5">Bank</th>
                  <th className="px-4 py-2.5">Duration (min)</th>
                  <th className="px-4 py-2.5">Pass %</th>
                  <th className="px-4 py-2.5">Camera Req.</th>
                  <th className="px-4 py-2.5">Fullscreen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {data.quizConfigs.map((cfg: any) => {
                  const counts = data.bankCounts.byWeek.find((b: any) => b.week === cfg.week);
                  return (
                    <tr key={cfg.week}>
                      <td className="px-4 py-2.5 font-bold">Week {cfg.week}</td>
                      <td className="px-4 py-2.5 tabular-nums">{counts?.mcq ?? 20} MCQ + {counts?.numerical ?? 5} Num</td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          min={15}
                          max={180}
                          defaultValue={cfg.duration_minutes}
                          onBlur={(e) => updateQuizConfig(cfg, { durationMinutes: Number(e.target.value) })}
                          className="w-20 rounded border border-slate-300 dark:border-white/20 bg-white dark:bg-slate-900 px-2 py-1 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          min={40}
                          max={100}
                          defaultValue={cfg.passing_score}
                          onBlur={(e) => updateQuizConfig(cfg, { passingScore: Number(e.target.value) })}
                          className="w-16 rounded border border-slate-300 dark:border-white/20 bg-white dark:bg-slate-900 px-2 py-1 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input type="checkbox" checked={Boolean(cfg.require_camera)} onChange={(e) => updateQuizConfig(cfg, { requireCamera: e.target.checked })} />
                      </td>
                      <td className="px-4 py-2.5">
                        <input type="checkbox" checked={Boolean(cfg.require_fullscreen)} onChange={(e) => updateQuizConfig(cfg, { requireFullscreen: e.target.checked })} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <form onSubmit={addCustomQuestion} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4 space-y-3 text-xs">
            <p className="font-black text-slate-950 dark:text-white flex items-center gap-1.5">
              <Plus size={14} /> Add Custom MCQ / Numerical Question
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select value={qWeek} onChange={(e) => setQWeek(Number(e.target.value))} className="rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900">
                {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>Week {i + 1}</option>)}
              </select>
              <select value={qKind} onChange={(e) => setQKind(e.target.value as any)} className="rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900">
                <option value="mcq">MCQ (2 marks)</option>
                <option value="numerical">Numerical (12 marks)</option>
              </select>
              <input value={qTopic} onChange={(e) => setQTopic(e.target.value)} placeholder="Topic" className="rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900 sm:col-span-2" />
            </div>
            <textarea rows={2} value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} placeholder="Question prompt..." className="w-full rounded border px-3 py-2 bg-white dark:bg-slate-900" required />
            {qKind === 'mcq' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {qOpts.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input type="radio" name="correctIdx" checked={qCorrectIdx === idx} onChange={() => setQCorrectIdx(idx)} />
                    <input value={opt} onChange={(e) => setQOpts((p) => p.map((o, i) => (i === idx ? e.target.value : o)))} placeholder={`Option ${idx + 1}`} className="flex-1 rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900" required />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="number" step="any" value={qCorrectVal} onChange={(e) => setQCorrectVal(e.target.value)} placeholder="Exact answer" className="rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900" required />
                <input type="number" step="any" value={qTolerance} onChange={(e) => setQTolerance(e.target.value)} placeholder="Tolerance (+/-)" className="rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900" />
                <input value={qUnit} onChange={(e) => setQUnit(e.target.value)} placeholder="Unit (e.g. MB, USD)" className="rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900" />
              </div>
            )}
            <input value={qExp} onChange={(e) => setQExp(e.target.value)} placeholder="Answer explanation shown after submission" className="w-full rounded border px-2.5 py-1.5 bg-white dark:bg-slate-900" />
            <button type="submit" className="rounded-lg bg-slate-950 dark:bg-[#582090] px-4 py-2 text-xs font-bold text-white cursor-pointer">
              Add Question
            </button>
          </form>
        </div>
      )}

      {/* 3 MAJOR EXAMS */}
      {section === 'exams' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {data.examConfigs.map((cfg: any) => (
              <div key={cfg.exam_type} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4 space-y-2.5 text-xs">
                <p className="font-black text-slate-950 dark:text-white">{cfg.title}</p>
                <p className="text-slate-500">After Week {cfg.after_week} · <strong>180 min locked</strong></p>
                <label className="flex items-center justify-between gap-2">
                  <span>Pass %</span>
                  <input type="number" min={40} max={100} defaultValue={cfg.passing_score} onBlur={(e) => updateExamConfig(cfg, { passingScore: Number(e.target.value) })} className="w-16 rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span>Require Webcam</span>
                  <input type="checkbox" checked={Boolean(cfg.require_camera)} onChange={(e) => updateExamConfig(cfg, { requireCamera: e.target.checked })} />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span>Require Fullscreen</span>
                  <input type="checkbox" checked={Boolean(cfg.require_fullscreen)} onChange={(e) => updateExamConfig(cfg, { requireFullscreen: e.target.checked })} />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span>Require Safe Exam Browser</span>
                  <input type="checkbox" checked={Boolean(cfg.require_seb)} onChange={(e) => updateExamConfig(cfg, { requireSeb: e.target.checked })} />
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span>Enforce Sunday 10 AM–1 PM IST</span>
                  <input
                    type="checkbox"
                    checked={cfg.enforce_sunday_window == null ? true : Boolean(cfg.enforce_sunday_window)}
                    onChange={(e) => updateExamConfig(cfg, { enforceSundayWindow: e.target.checked })}
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-black uppercase tracking-wider text-slate-500">Major Exam Attempts ({data.majorAttempts.length})</p>
            {data.majorAttempts.length === 0 ? (
              <p className="text-xs text-slate-500 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-6 text-center">No major exam attempts yet.</p>
            ) : (
              data.majorAttempts.map((a: any) => {
                const draft = examScores[a.id] || { score: a.subjectiveScore != null ? String(a.subjectiveScore) : '', feedback: a.feedback || '' };
                return (
                  <div key={a.id} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap justify-between gap-2">
                      <strong>{a.examType} · {a.learnerName} ({a.learnerEmail})</strong>
                      <span className="font-bold">Obj: {a.objectiveScore}/{a.objectiveMax} · Incidents: {a.incidentsCount} · {a.status}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input type="number" min={0} max={a.subjectiveMax} placeholder={`Subj /${a.subjectiveMax}`} value={draft.score} onChange={(e) => setExamScores((p) => ({ ...p, [a.id]: { ...draft, score: e.target.value } }))} className="w-28 rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                      <input placeholder="Feedback..." value={draft.feedback} onChange={(e) => setExamScores((p) => ({ ...p, [a.id]: { ...draft, feedback: e.target.value } }))} className="flex-1 min-w-[180px] rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/lms/v2/admin/exams/attempts/${a.id}/grade`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({ subjectiveScore: Number(draft.score || 0), feedback: draft.feedback }),
                          });
                          flash('Major exam result published.');
                          void load();
                        }}
                        className="rounded bg-[#582090] px-3 py-1 font-bold text-white cursor-pointer"
                      >
                        Publish Result
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PROCTOR INCIDENTS */}
      {section === 'incidents' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020]">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase text-slate-500">
              <tr><th className="px-4 py-2.5">Time</th><th className="px-4 py-2.5">Learner</th><th className="px-4 py-2.5">Type</th><th className="px-4 py-2.5">Event</th><th className="px-4 py-2.5">Detail</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {data.incidents.map((ev: any) => (
                <tr key={ev.id}>
                  <td className="px-4 py-2 tabular-nums">{new Date(ev.created_at).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-2 font-semibold">{ev.learner_name}</td>
                  <td className="px-4 py-2 uppercase text-[10px]">{ev.assessment_kind}</td>
                  <td className="px-4 py-2 font-bold text-amber-700 dark:text-amber-300">{ev.event_type}</td>
                  <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{ev.detail}</td>
                </tr>
              ))}
              {data.incidents.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No monitoring incidents logged yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 6 MAJOR PROJECTS */}
      {section === 'projects' && (
        <div className="space-y-2.5">
          {data.projectSubmissions.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-8 text-center text-xs text-slate-500">
              No project submissions yet.
            </div>
          ) : (
            data.projectSubmissions.map((s: any) => {
              const d = projDrafts[s.id] || { status: s.status, marks: s.marks != null ? String(s.marks) : '', feedback: s.feedback || '' };
              return (
                <div key={s.id} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <strong className="text-slate-950 dark:text-white">P{s.projectId} · {s.projectTitle}</strong>
                      <p className="text-slate-500">{s.learnerName} ({s.learnerEmail})</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.fileUrl && <a href={s.fileUrl} className="inline-flex items-center gap-1 font-bold text-[#582090] dark:text-[#d8b4fe]"><Download size={12} /> {s.fileName}</a>}
                      {s.githubUrl && <a href={s.githubUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#582090] dark:text-[#d8b4fe]">GitHub</a>}
                      {s.deployUrl && <a href={s.deployUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#582090] dark:text-[#d8b4fe]">Live</a>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select value={d.status} onChange={(e) => setProjDrafts((p) => ({ ...p, [s.id]: { ...d, status: e.target.value } }))} className="rounded border px-2 py-1 bg-white dark:bg-slate-900">
                      {['submitted', 'under_review', 'revision_required', 'evaluated', 'accepted'].map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <input type="number" min={0} max={100} placeholder="Marks /100" value={d.marks} onChange={(e) => setProjDrafts((p) => ({ ...p, [s.id]: { ...d, marks: e.target.value } }))} className="w-24 rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                    <input placeholder="Feedback..." value={d.feedback} onChange={(e) => setProjDrafts((p) => ({ ...p, [s.id]: { ...d, feedback: e.target.value } }))} className="flex-1 min-w-[160px] rounded border px-2 py-1 bg-white dark:bg-slate-900" />
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/lms/v2/admin/projects/${s.id}/review`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          credentials: 'include',
                          body: JSON.stringify({ status: d.status, marks: d.marks === '' ? undefined : Number(d.marks), feedback: d.feedback }),
                        });
                        flash(`Project P${s.projectId} review saved.`);
                        void load();
                      }}
                      className="rounded bg-[#582090] px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      Save Review
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
