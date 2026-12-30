import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, BookOpen, FileText, Award, CreditCard, ShieldAlert, GraduationCap } from 'lucide-react';
import type { NotificationItem } from './LmsTypes';

interface NotificationsPanelProps {
  onNavigate?: (hashLink: string) => void;
}

const ICON_MAP: Record<NotificationItem['type'], React.ElementType> = {
  enrollment: GraduationCap,
  assignment: FileText,
  exam: BookOpen,
  certificate: Award,
  payment: CreditCard,
  course: BookOpen,
  system: ShieldAlert,
};

export default function NotificationsPanel({ onNavigate }: NotificationsPanelProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lms/notifications', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications || []);
        const nextCount = Number(data.unreadCount || 0);
        setUnread(nextCount);
        window.dispatchEvent(
          new CustomEvent('mvx-notifications-updated', { detail: { unreadCount: nextCount } })
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (item: NotificationItem) => {
    if (!item.isRead) {
      await fetch(`/api/lms/notifications/${item.id}/read`, { method: 'POST', credentials: 'include' });
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
      setUnread((c) => {
        const next = Math.max(0, c - 1);
        window.dispatchEvent(
          new CustomEvent('mvx-notifications-updated', { detail: { unreadCount: next } })
        );
        return next;
      });
    }
    if (item.link && onNavigate) onNavigate(item.link);
  };

  const markAll = async () => {
    await fetch('/api/lms/notifications/read-all', { method: 'POST', credentials: 'include' });
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnread(0);
    window.dispatchEvent(
      new CustomEvent('mvx-notifications-updated', { detail: { unreadCount: 0 } })
    );
  };

  return (
    <div className="space-y-4">
      <div className="mvx-no-tilt rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#0c1020] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
            <Bell size={18} />
          </span>
          <div>
            <h2 className="text-base font-black text-slate-950 dark:text-white leading-tight">
              Notifications {unread > 0 ? `(${unread} unread)` : ''}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updates for enrollments, courses, assignments, examinations, and certificates.
            </p>
          </div>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <CheckCheck size={14} />
            Mark All Read
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {loading ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-10 text-center text-xs font-bold text-slate-500">
            Loading notifications...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c1020] p-10 text-center space-y-1.5">
            <Bell size={26} className="mx-auto text-slate-400" />
            <p className="text-sm font-black text-slate-900 dark:text-white">No notifications yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">You&apos;re all caught up.</p>
          </div>
        ) : (
          items.map((item) => {
            const Icon = ICON_MAP[item.type] || Bell;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => markRead(item)}
                className={`w-full flex items-start gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  item.isRead
                    ? 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#0c1020]'
                    : 'border-purple-300 bg-purple-50/70 dark:border-[#582090]/40 dark:bg-purple-500/10'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-black text-slate-950 dark:text-white truncate">{item.title}</p>
                    {!item.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-[#582090] dark:bg-[#c878f8]" />}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">{item.message}</p>
                  <p className="text-[10.5px] text-slate-400 mt-1 tabular-nums">
                    {new Date(item.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
