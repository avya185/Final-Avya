import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  ExternalLink,
  GraduationCap,
  Inbox,
  LogOut,
  Mail,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CrmPanel from './lms/CrmPanel';
import AdminPanel from './lms/AdminPanel';

export type AdminPortalSection = 'crm-all' | 'crm-query' | 'crm-contact' | 'crm-academy' | 'platform';

interface AdminDashboardPageProps {
  theme: 'light' | 'dark';
  activeSection?: string;
  onSectionChange: (section: AdminPortalSection) => void;
  onThemeToggle: () => void;
  onViewChange: (view: string, slug?: string) => void;
}

const VALID_SECTIONS = new Set<AdminPortalSection>([
  'crm-all',
  'crm-query',
  'crm-contact',
  'crm-academy',
  'platform',
]);

const SECTION_META: Record<
  AdminPortalSection,
  { title: string; subtitle: string; Icon: React.ElementType }
> = {
  'crm-all': {
    title: 'Website CRM Overview',
    subtitle: 'All leads across 1. Query, 2. Contact, and 3. Login to MaVionix AI Academy.',
    Icon: UserCheck,
  },
  'crm-query': {
    title: '1. Quick Query Leads',
    subtitle: 'Leads submitted via the homepage Quick Query form.',
    Icon: Inbox,
  },
  'crm-contact': {
    title: '2. Contact Form Leads',
    subtitle: 'Full project inquiries submitted via the Contact page.',
    Icon: Mail,
  },
  'crm-academy': {
    title: '3. MaVionix AI Academy Logins',
    subtitle: 'Accounts created or logged into MaVionix AI Academy.',
    Icon: GraduationCap,
  },
  platform: {
    title: 'Platform Administration',
    subtitle: 'Courses, enrolled students, Razorpay gateway, assessments, certificates, and audit logs.',
    Icon: BarChart3,
  },
};

export default function AdminDashboardPage({
  theme,
  activeSection = 'crm-all',
  onSectionChange,
  onThemeToggle,
  onViewChange,
}: AdminDashboardPageProps) {
  const { user, loading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const section: AdminPortalSection = VALID_SECTIONS.has(activeSection as AdminPortalSection)
    ? (activeSection as AdminPortalSection)
    : 'crm-all';

  useEffect(() => {
    if (!loading && !user) {
      onViewChange('admin-login');
    }
  }, [loading, user, onViewChange]);

  const handleSignOut = async () => {
    await logout();
    onViewChange('admin-login');
  };

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 text-xs font-bold text-slate-500 dark:bg-[#050a16] dark:text-slate-400">
        Verifying administrator session...
      </div>
    );
  }

  if (!user) return null;

  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 p-6 dark:bg-[#050a16]">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-lg dark:border-rose-500/35 dark:bg-[#0b1020]">
          <ShieldCheck size={32} className="mx-auto mb-3 text-rose-600 dark:text-rose-400" />
          <h1 className="text-lg font-black text-slate-950 dark:text-white">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            You are signed in as <strong>{user.email}</strong> ({user.role || 'student'}). The standalone CRM &amp; Admin Portal is restricted to administrator accounts.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white dark:bg-[#582090] cursor-pointer"
            >
              Sign In as Admin
            </button>
            <button
              type="button"
              onClick={() => onViewChange('dashboard')}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 dark:border-white/20 dark:text-slate-200 cursor-pointer"
            >
              Back to AI Academy
            </button>
          </div>
        </div>
      </div>
    );
  }

  const meta = SECTION_META[section];
  const HeaderIcon = meta.Icon;

  const navGroups: Array<{
    heading: string;
    items: Array<{ id: AdminPortalSection; label: string; Icon: React.ElementType }>;
  }> = [
    {
      heading: 'WEBSITE CRM',
      items: [
        { id: 'crm-all', label: 'All Leads Overview', Icon: UserCheck },
        { id: 'crm-query', label: '1. Query Leads', Icon: Inbox },
        { id: 'crm-contact', label: '2. Contact Leads', Icon: Mail },
        { id: 'crm-academy', label: '3. Academy Logins', Icon: GraduationCap },
      ],
    },
    {
      heading: 'ADMINISTRATION',
      items: [{ id: 'platform', label: 'Platform Admin', Icon: BarChart3 }],
    },
  ];

  const sourceMap: Record<Exclude<AdminPortalSection, 'platform'>, 'all' | 'Quick Query Form' | 'Contact Form' | 'MaVionix Academy'> = {
    'crm-all': 'all',
    'crm-query': 'Quick Query Form',
    'crm-contact': 'Contact Form',
    'crm-academy': 'MaVionix Academy',
  };

  return (
    <div className="mvx-dashboard-flat flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900 dark:bg-[#050a16] dark:text-slate-100">
      {/* Standalone Admin Top Header (separate from Website Navbar & AI Academy) */}
      <header className="sticky top-0 z-40 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 dark:border-white/10 dark:bg-[#0b1020]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle admin sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-white/15 dark:text-slate-200 cursor-pointer"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <img
            src="/mavionix-logo.png"
            alt="MaVionix India Private Limited"
            className="h-8 w-8 rounded-lg object-contain shrink-0"
          />
          <div className="min-w-0 leading-none">
            <p className="truncate text-sm font-black tracking-tight text-slate-950 dark:text-white">
              MaVionix India Private Limited
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#582090] dark:text-[#d8b4fe]">
              Admin &amp; CRM Portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onViewChange('home')}
            className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            Website
            <ExternalLink size={12} />
          </button>
          <button
            type="button"
            onClick={onThemeToggle}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-[#582090] dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-[#d8b4fe]">
            <ShieldCheck size={12} />
            {user.email}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-950/35 dark:text-rose-200 cursor-pointer"
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-5 dark:border-white/10 dark:bg-[#0b1020]">
          <nav className="flex-1 space-y-6" aria-label="Admin Portal navigation">
            {navGroups.map((group) => (
              <div key={group.heading}>
                <p className="mb-2 px-2.5 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  {group.heading}
                </p>
                <div className="space-y-1">
                  {group.items.map(({ id, label, Icon }) => {
                    const active = section === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSectionChange(id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-purple-50 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        <Icon size={15} className="shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="mt-6 border-t border-slate-100 pt-4 px-2 dark:border-white/10">
            <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
              Standalone Portal · Separate from AI Academy LMS
            </p>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-64 max-w-[82vw] flex-col bg-white p-4 shadow-xl dark:bg-[#0b1020]">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
                <span className="text-xs font-black uppercase tracking-wider text-[#582090] dark:text-[#d8b4fe]">
                  Admin &amp; CRM
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close sidebar"
                  className="text-slate-500 dark:text-slate-300 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="space-y-5 flex-1">
                {navGroups.map((group) => (
                  <div key={group.heading}>
                    <p className="mb-2 px-2 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                      {group.heading}
                    </p>
                    <div className="space-y-1">
                      {group.items.map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            onSectionChange(id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold cursor-pointer ${
                            section === id
                              ? 'bg-purple-50 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Icon size={15} />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#582090] dark:bg-purple-500/20 dark:text-[#d8b4fe]">
                  <HeaderIcon size={20} />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 dark:text-white">
                    {meta.title}
                  </h1>
                  <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {meta.subtitle}
                  </p>
                </div>
              </div>
            </div>

            {section === 'platform' ? (
              <AdminPanel hideCrmTab onViewChange={onViewChange} />
            ) : (
              <CrmPanel
                lockedSource={sourceMap[section]}
                onSelectSource={(src) => {
                  if (src === 'all') onSectionChange('crm-all');
                  else if (src === 'Quick Query Form') onSectionChange('crm-query');
                  else if (src === 'Contact Form') onSectionChange('crm-contact');
                  else onSectionChange('crm-academy');
                }}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
