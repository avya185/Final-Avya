import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Columns3,
  Download,
  LayoutList,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  UserCheck,
  X,
} from 'lucide-react';

const CRM_STATUSES = [
  'New',
  'Contacted',
  'Nurture',
  'Qualified',
  'Converted',
  'Unqualified',
  'Junk',
] as const;

const STATUS_BADGE: Record<string, string> = {
  New: 'bg-purple-50 text-[#582090] border-purple-200 dark:bg-purple-500/15 dark:text-[#d8b4fe] dark:border-purple-400/35',
  Contacted: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/35',
  Nurture: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-[#582090]/15 dark:text-indigo-200 dark:border-indigo-400/35',
  Qualified: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/35',
  Converted: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/35',
  Unqualified: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  Junk: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/35',
};

const SYNC_BADGE: Record<string, { label: string; cls: string }> = {
  synced: {
    label: 'Synced',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30',
  },
  pending: {
    label: 'Pending',
    cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
  },
  failed: {
    label: 'Sync Failed',
    cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/30',
  },
  local_only: {
    label: 'Local SQLite',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

interface CrmLead {
  id: string;
  namingSeries: string;
  leadName: string;
  email: string;
  mobileNo: string | null;
  organization: string | null;
  industry: string | null;
  territory: string | null;
  source: string;
  sources: string[];
  status: string;
  interestService: string | null;
  budgetText: string | null;
  preferredDate: string | null;
  lastMessage: string | null;
  loginCount: number;
  touchpointsCount: number;
  frappeSyncStatus: string;
  frappeLeadName: string | null;
  frappeLastError: string | null;
  frappeSyncedAt: string | null;
  createdAt: string;
  lastInteractionAt: string;
}

interface CrmStatusSummary {
  frappeConfigured: boolean;
  frappeBaseUrl: string | null;
  totalLeads: number;
  byStatus: Record<string, number>;
  bySourceTouchpoint: { quickQuery: number; contactForm: number; academy: number };
  bySync: Record<string, number>;
}

interface CrmLeadDetail {
  lead: CrmLead;
  activities: Array<{
    id: string;
    eventType: string;
    summary: string;
    actor: string;
    createdAt: string;
  }>;
  notes: Array<{
    id: string;
    author: string;
    body: string;
    createdAt: string;
  }>;
}

export type CrmLeadSourceFilter = 'all' | 'Quick Query Form' | 'Contact Form' | 'MaVionix Academy';

export default function CrmPanel({
  lockedSource,
  onSelectSource,
}: {
  lockedSource?: CrmLeadSourceFilter;
  onSelectSource?: (source: CrmLeadSourceFilter) => void;
} = {}) {
  const [summary, setSummary] = useState<CrmStatusSummary | null>(null);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<CrmLeadSourceFilter>(lockedSource || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('board');
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);

  useEffect(() => {
    if (lockedSource !== undefined) {
      setSourceFilter(lockedSource);
    }
  }, [lockedSource]);

  const effectiveSource: CrmLeadSourceFilter = lockedSource ?? sourceFilter;

  const [selected, setSelected] = useState<CrmLeadDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [syncingOne, setSyncingOne] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (effectiveSource !== 'all') params.set('source', effectiveSource);
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const [statusRes, leadsRes] = await Promise.all([
        fetch('/api/crm/status', { credentials: 'include' }),
        fetch(`/api/crm/leads?${params.toString()}`, { credentials: 'include' }),
      ]);
      const statusJson = await statusRes.json().catch(() => ({}));
      const leadsJson = await leadsRes.json().catch(() => ({}));
      if (!statusRes.ok || !leadsRes.ok) {
        setError(statusJson?.error || leadsJson?.error || 'Could not load CRM leads.');
        return;
      }
      setSummary(statusJson);
      setLeads(leadsJson.leads || []);
    } catch {
      setError('Network error loading CRM data.');
    } finally {
      setLoading(false);
    }
  }, [query, effectiveSource, statusFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadData();
    }, 180);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const openLead = async (id: string) => {
    setDetailLoading(true);
    setError(null);
    setNoteText('');
    try {
      const res = await fetch(`/api/crm/leads/${encodeURIComponent(id)}`, { credentials: 'include' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not load lead details.');
        return;
      }
      setSelected(json);
    } catch {
      setError('Network error loading lead details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const updateStatus = async (leadId: string, nextStatus: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/crm/leads/${encodeURIComponent(leadId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not update lead status.');
        return;
      }
      flash(`Lead status updated to ${nextStatus}.`);
      setLeads((prev) => prev.map((l) => (l.id === leadId ? json.lead : l)));
      if (selected?.lead.id === leadId) {
        void openLead(leadId);
      }
      void loadData();
    } catch {
      setError('Network error updating lead status.');
    }
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || noteText.trim().length < 2) return;
    setSavingNote(true);
    setError(null);
    try {
      const res = await fetch(`/api/crm/leads/${encodeURIComponent(selected.lead.id)}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ body: noteText.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Could not add note.');
        return;
      }
      setNoteText('');
      flash('Note saved.');
      void openLead(selected.lead.id);
    } catch {
      setError('Network error saving note.');
    } finally {
      setSavingNote(false);
    }
  };

  const syncSingle = async (leadId: string) => {
    setSyncingOne(true);
    setError(null);
    try {
      const res = await fetch(`/api/crm/leads/${encodeURIComponent(leadId)}/sync`, {
        method: 'POST',
        credentials: 'include',
      });
      const json = await res.json().catch(() => ({}));
      if (json?.status === 'local_only') {
        flash('Saved locally in SQLite. Set FRAPPE_CRM_* in .env to sync remotely.');
      } else if (json?.ok) {
        flash(`Synced to Frappe CRM as ${json.frappeLeadName}.`);
      } else {
        setError(json?.error || 'Frappe CRM sync failed.');
      }
      void openLead(leadId);
      void loadData();
    } catch {
      setError('Network error syncing lead.');
    } finally {
      setSyncingOne(false);
    }
  };

  const syncAllPending = async () => {
    setSyncingAll(true);
    setError(null);
    try {
      const res = await fetch('/api/crm/sync-pending', {
        method: 'POST',
        credentials: 'include',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || 'Batch sync unavailable.');
        return;
      }
      flash(`Batch sync complete: ${json.synced} synced, ${json.failed} failed.`);
      void loadData();
    } catch {
      setError('Network error running batch sync.');
    } finally {
      setSyncingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Frappe CRM Connection Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <UserCheck size={16} className="text-[#582090] dark:text-[#d8b4fe] shrink-0" />
            <h3 className="text-sm font-black text-slate-950 dark:text-white">
              Frappe CRM Lead Pipeline
            </h3>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                summary?.frappeConfigured
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200'
              }`}
            >
              {summary?.frappeConfigured ? 'Frappe Connected' : 'Local SQLite Mode'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {summary?.frappeConfigured
              ? `Auto-syncing Quick Query, Contact Form, and MaVionix Academy logins to ${summary.frappeBaseUrl}.`
              : 'Every Quick Query, Contact Form submission, and MaVionix Academy login is captured here in SQLite. Add FRAPPE_CRM_URL, FRAPPE_CRM_API_KEY, and FRAPPE_CRM_API_SECRET in .env to auto-sync to your Frappe CRM instance.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary?.frappeConfigured && (
            <button
              type="button"
              disabled={syncingAll}
              onClick={syncAllPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-bold text-[#582090] dark:border-purple-400/40 dark:bg-purple-500/15 dark:text-[#d8b4fe] disabled:opacity-60 cursor-pointer"
            >
              {syncingAll ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              Sync Pending
            </button>
          )}
          <a
            href="/api/crm/leads/export.csv"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download size={13} />
            Export CSV
          </a>
        </div>
      </div>

      {/* 3 Primary Lead Stream Cards (1. Query, 2. Contact, 3. Login to MaVionix AI Academy) */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              src: 'Quick Query Form' as CrmLeadSourceFilter,
              step: '1. Query',
              desc: 'Homepage Quick Query submissions',
              count: summary.bySourceTouchpoint.quickQuery,
            },
            {
              src: 'Contact Form' as CrmLeadSourceFilter,
              step: '2. Contact',
              desc: 'Contact page project inquiries',
              count: summary.bySourceTouchpoint.contactForm,
            },
            {
              src: 'MaVionix Academy' as CrmLeadSourceFilter,
              step: '3. Login to MaVionix AI Academy',
              desc: 'Student sign-ups & logins',
              count: summary.bySourceTouchpoint.academy,
            },
          ].map((card) => {
            const active = effectiveSource === card.src;
            return (
              <button
                key={card.src}
                type="button"
                onClick={() => {
                  const next = active ? 'all' : card.src;
                  if (onSelectSource) onSelectSource(next);
                  else setSourceFilter(next);
                }}
                className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#582090] bg-purple-50/75 dark:border-[#b85ee6]/55 dark:bg-purple-950/35'
                    : 'border-slate-200/85 bg-white hover:border-purple-300 dark:border-white/10 dark:bg-[#0c1020] dark:hover:border-white/25'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-950 dark:text-white">
                      {card.step}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {card.desc}
                    </p>
                  </div>
                  <span className="text-2xl font-black text-[#582090] dark:text-[#d8b4fe] tabular-nums leading-none">
                    {card.count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Pipeline KPIs */}
      {summary && (
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: 'Total Leads', value: summary.totalLeads },
            { label: 'New', value: summary.byStatus.New || 0 },
            { label: 'Frappe Synced', value: summary.bySync.synced || 0 },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] px-4 py-3 flex items-center justify-between gap-2"
            >
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {item.label}
              </p>
              <p className="text-lg font-black text-slate-950 dark:text-white tabular-nums">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/35 dark:text-emerald-200">
          <CheckCircle2 size={14} /> {toast}
        </div>
      )}
      {error && (
        <div role="alert" style={{ textShadow: 'none' }} className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/35 dark:text-rose-300">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, phone, service, or lead ID..."
            className="w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0c1020] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>
        {lockedSource === undefined && (
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as CrmLeadSourceFilter)}
            aria-label="Filter by source"
            className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0c1020] px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Sources</option>
            <option value="Quick Query Form">1. Quick Query Form</option>
            <option value="Contact Form">2. Contact Form</option>
            <option value="MaVionix Academy">3. MaVionix AI Academy</option>
          </select>
        )}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0c1020] px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
        >
          <option value="all">All Statuses</option>
          {CRM_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div
          role="group"
          aria-label="CRM view mode"
          className="inline-flex items-center rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0c1020] p-0.5"
        >
          <button
            type="button"
            onClick={() => setViewMode('board')}
            aria-pressed={viewMode === 'board'}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              viewMode === 'board'
                ? 'bg-[#582090] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            <Columns3 size={13} />
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#582090] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            <LayoutList size={13} />
            List
          </button>
        </div>
      </div>

      {/* Leads View (Kanban Board or Table List) */}
      {viewMode === 'board' ? (
        loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] py-12 text-xs font-semibold text-slate-500">
            <Loader2 size={16} className="animate-spin text-purple-600" />
            Loading CRM pipeline...
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {(statusFilter === 'all' ? CRM_STATUSES : CRM_STATUSES.filter((s) => s === statusFilter)).map((stage) => {
              const stageLeads = leads.filter((l) => l.status === stage);
              const isOver = dragOverStatus === stage;
              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverStatus !== stage) setDragOverStatus(stage);
                  }}
                  onDragLeave={() => {
                    if (dragOverStatus === stage) setDragOverStatus(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData('text/plain') || draggingLeadId;
                    setDragOverStatus(null);
                    setDraggingLeadId(null);
                    const found = leads.find((l) => l.id === droppedId);
                    if (found && found.status !== stage) {
                      void updateStatus(found.id, stage);
                    }
                  }}
                  className={`flex min-w-[238px] w-[238px] shrink-0 flex-col rounded-xl border p-2.5 transition-colors ${
                    isOver
                      ? 'border-[#582090] bg-purple-50/70 dark:border-[#b85ee6]/55 dark:bg-purple-950/35'
                      : 'border-slate-200/85 dark:border-white/10 bg-slate-50/75 dark:bg-[#090d1b]'
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${STATUS_BADGE[stage] || STATUS_BADGE.New}`}>
                      {stage}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {stageLeads.length}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-2 min-h-[140px]">
                    {stageLeads.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-white/10 px-2 py-6 text-center text-[11px] text-slate-400 dark:text-slate-500">
                        Drop lead here
                      </div>
                    ) : (
                      stageLeads.map((lead) => {
                        const syncBadge = SYNC_BADGE[lead.frappeSyncStatus] || SYNC_BADGE.local_only;
                        return (
                          <div
                            key={lead.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggingLeadId(lead.id);
                              e.dataTransfer.setData('text/plain', lead.id);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              setDraggingLeadId(null);
                              setDragOverStatus(null);
                            }}
                            className={`rounded-lg border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#0f1529] p-3 text-xs space-y-2 cursor-grab active:cursor-grabbing ${
                              draggingLeadId === lead.id ? 'opacity-55' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openLead(lead.id)}
                                className="text-left font-bold text-slate-950 dark:text-white hover:text-[#582090] dark:hover:text-[#e9d5ff] leading-snug cursor-pointer"
                              >
                                {lead.leadName}
                              </button>
                              <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold ${syncBadge.cls}`}>
                                {syncBadge.label}
                              </span>
                            </div>

                            <div className="space-y-0.5">
                              <p className="truncate text-[11px] text-slate-600 dark:text-slate-300">{lead.email}</p>
                              <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500">{lead.namingSeries}</p>
                            </div>

                            {lead.interestService && (
                              <p className="truncate text-[11px] font-medium text-[#582090] dark:text-[#d8b4fe]">
                                {lead.interestService}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-1">
                              {(lead.sources.length > 0 ? lead.sources : [lead.source]).map((src) => (
                                <span
                                  key={src}
                                  className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200"
                                >
                                  {src === 'Quick Query Form' ? 'Quick Query' : src === 'Contact Form' ? 'Contact' : 'Academy'}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-slate-100 dark:border-white/10 pt-2">
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                {new Date(lead.lastInteractionAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                })}
                              </span>
                              <button
                                type="button"
                                onClick={() => openLead(lead.id)}
                                className="text-[10.5px] font-bold text-[#582090] dark:text-[#d8b4fe] hover:underline cursor-pointer"
                              >
                                Details →
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
      <div className="overflow-x-auto rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs font-semibold text-slate-500">
            <Loader2 size={16} className="animate-spin text-purple-600" />
            Loading CRM leads...
          </div>
        ) : leads.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            No leads match the current filters yet.
          </div>
        ) : (
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Sources</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Activity</th>
                <th className="px-4 py-3">Frappe Sync</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {leads.map((lead) => {
                const syncBadge = SYNC_BADGE[lead.frappeSyncStatus] || SYNC_BADGE.local_only;
                return (
                  <tr key={lead.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-950 dark:text-white">{lead.leadName}</p>
                      <p className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">{lead.namingSeries}</p>
                      {lead.interestService && (
                        <p className="mt-0.5 text-[11px] text-[#582090] dark:text-[#d8b4fe] truncate max-w-[200px]">
                          {lead.interestService}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 space-y-0.5">
                      <p className="text-slate-800 dark:text-slate-200">{lead.email}</p>
                      {lead.mobileNo && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{lead.mobileNo}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {(lead.sources.length > 0 ? lead.sources : [lead.source]).map((src) => (
                          <span
                            key={src}
                            className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200"
                          >
                            {src === 'Quick Query Form' ? 'Quick Query' : src === 'Contact Form' ? 'Contact' : 'Academy'}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.status}
                        onChange={(e) => updateStatus(lead.id, e.target.value)}
                        aria-label={`Change status for ${lead.leadName}`}
                        className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold cursor-pointer ${STATUS_BADGE[lead.status] || STATUS_BADGE.New}`}
                      >
                        {CRM_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">
                      <p>{lead.touchpointsCount} event{lead.touchpointsCount === 1 ? '' : 's'}</p>
                      {lead.loginCount > 0 && (
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {lead.loginCount} login{lead.loginCount === 1 ? '' : 's'}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${syncBadge.cls}`}>
                        {syncBadge.label}
                      </span>
                      {lead.frappeLeadName && (
                        <p className="mt-0.5 text-[10px] font-mono text-slate-500">{lead.frappeLeadName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(lead.lastInteractionAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openLead(lead.id)}
                        className="rounded-lg border border-purple-200 dark:border-purple-400/35 bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-[11px] font-bold text-[#582090] dark:text-[#d8b4fe] hover:bg-purple-100 dark:hover:bg-purple-500/25 cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      )}

      {/* Lead Detail Modal */}
      {typeof document !== 'undefined' &&
        (detailLoading || selected) &&
        createPortal(
          <div
            className="mvx-modal-scrim fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="CRM Lead Details"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelected(null);
            }}
          >
            <div className="mvx-solid-modal mvx-no-tilt flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-mono font-bold text-[#582090] dark:text-[#d8b4fe]">
                    {selected?.lead.namingSeries || 'Loading...'}
                  </p>
                  <h2 className="text-lg font-black text-slate-950 dark:text-white truncate">
                    {selected?.lead.leadName || 'Lead Details'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close lead details"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
                {detailLoading && !selected ? (
                  <div className="py-10 text-center text-slate-500">
                    <Loader2 size={18} className="mx-auto mb-2 animate-spin text-purple-600" />
                    Loading lead profile...
                  </div>
                ) : selected ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50 p-4">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
                        <Mail size={13} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
                        <span className="truncate">{selected.lead.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
                        <Phone size={13} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
                        <span>{selected.lead.mobileNo || 'Not provided'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <label htmlFor="crm-detail-status" className="font-bold text-slate-500">Status:</label>
                        <select
                          id="crm-detail-status"
                          value={selected.lead.status}
                          onChange={(e) => void updateStatus(selected.lead.id, e.target.value)}
                          className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold cursor-pointer ${STATUS_BADGE[selected.lead.status] || STATUS_BADGE.New}`}
                        >
                          {CRM_STATUSES.map((s) => (
                            <option key={s} value={s} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <span className="font-bold text-slate-500">Sources: </span>
                        <span className="text-slate-900 dark:text-white">
                          {(selected.lead.sources || [selected.lead.source]).join(', ')}
                        </span>
                      </div>
                      {selected.lead.interestService && (
                        <div className="sm:col-span-2">
                          <span className="font-bold text-slate-500">Service / Topic: </span>
                          <span className="text-slate-900 dark:text-white">{selected.lead.interestService}</span>
                        </div>
                      )}
                      {selected.lead.budgetText && (
                        <div>
                          <span className="font-bold text-slate-500">Budget: </span>
                          <span className="text-slate-900 dark:text-white">{selected.lead.budgetText}</span>
                        </div>
                      )}
                      {selected.lead.preferredDate && (
                        <div>
                          <span className="font-bold text-slate-500">Preferred Date: </span>
                          <span className="text-slate-900 dark:text-white">{selected.lead.preferredDate}</span>
                        </div>
                      )}
                    </div>

                    {selected.lead.lastMessage && (
                      <div className="rounded-xl border border-purple-200/80 dark:border-[#582090]/30 bg-purple-50/50 dark:bg-purple-950/25 p-3.5 space-y-1">
                        <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#582090] dark:text-[#d8b4fe] flex items-center gap-1.5">
                          <MessageSquare size={12} /> Latest Inquiry Message
                        </p>
                        <p className="text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                          {selected.lead.lastMessage}
                        </p>
                      </div>
                    )}

                    {/* Frappe CRM Sync Box */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-white/10 p-3.5">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          Frappe CRM Sync: {(SYNC_BADGE[selected.lead.frappeSyncStatus] || SYNC_BADGE.local_only).label}
                          {selected.lead.frappeLeadName ? ` (${selected.lead.frappeLeadName})` : ''}
                        </p>
                        {selected.lead.frappeLastError && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-300 mt-0.5">
                            {selected.lead.frappeLastError}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={syncingOne}
                        onClick={() => syncSingle(selected.lead.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 dark:border-purple-400/35 bg-purple-50 dark:bg-purple-500/15 px-3 py-1.5 text-[11px] font-bold text-[#582090] dark:text-[#d8b4fe] disabled:opacity-60 cursor-pointer"
                      >
                        {syncingOne ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                        Sync Now
                      </button>
                    </div>

                    {/* Add Note */}
                    <form onSubmit={addNote} className="space-y-2">
                      <label className="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Add Internal Note
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Record follow-up details, call notes, or next step..."
                          className="flex-1 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="submit"
                          disabled={savingNote || noteText.trim().length < 2}
                          style={{ background: '#582090', color: '#ffffff' }}
                          className="mvx-badge-white inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
                        >
                          {savingNote ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                          Save
                        </button>
                      </div>
                    </form>

                    {selected.notes.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-500">Notes</p>
                        {selected.notes.map((n) => (
                          <div key={n.id} className="rounded-lg border border-slate-200 dark:border-white/10 p-3">
                            <p className="text-slate-800 dark:text-slate-100">{n.body}</p>
                            <p className="mt-1 text-[10.5px] text-slate-500">
                              {n.author} · {new Date(n.createdAt).toLocaleString('en-IN')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Activity Timeline */}
                    <div className="space-y-2">
                      <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Clock size={12} /> Activity Timeline ({selected.activities.length})
                      </p>
                      <div className="space-y-2">
                        {selected.activities.map((a) => (
                          <div
                            key={a.id}
                            className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/40 px-3 py-2"
                          >
                            <p className="text-slate-800 dark:text-slate-200">{a.summary}</p>
                            <span className="shrink-0 text-[10px] text-slate-500 tabular-nums">
                              {new Date(a.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
