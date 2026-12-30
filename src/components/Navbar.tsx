import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
  LogOut,
  User,
  UserCog,
  Award,
  ShieldCheck,
  Settings,
  BookOpen,
  CreditCard,
  Bell,
  GraduationCap,
  Layers,
  BarChart3,
} from 'lucide-react';
import { useCurrency, SUPPORTED_CURRENCIES } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import { SERVICES } from '../data';

interface NavbarProps {
  currentView: string;
  dashboardTab?: string;
  onDashboardTabChange?: (tab: string) => void;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  onViewChange: (view: string, slug?: string) => void;
}

const STUDENT_DASH_ITEMS = [
  { tab: 'courses', label: 'Courses', Icon: Layers },
  { tab: 'learning', label: 'My Learning', Icon: BookOpen },
  { tab: 'profile', label: 'My Profile', Icon: User },
  { tab: 'certificates', label: 'Certificates', Icon: Award },
  { tab: 'payments', label: 'My Payments', Icon: CreditCard },
  { tab: 'notifications', label: 'Notifications', Icon: Bell },
  { tab: 'edit-profile', label: 'Edit Profile', Icon: UserCog },
  { tab: 'security', label: 'Security', Icon: ShieldCheck },
  { tab: 'settings', label: 'More', Icon: Settings },
] as const;

const INSTRUCTOR_DASH_ITEMS = [
  { tab: 'courses', label: 'Courses', Icon: Layers },
  { tab: 'instructor', label: 'Instructor Console', Icon: GraduationCap },
  { tab: 'notifications', label: 'Notifications', Icon: Bell },
  { tab: 'profile', label: 'My Profile', Icon: User },
  { tab: 'edit-profile', label: 'Edit Profile', Icon: UserCog },
  { tab: 'security', label: 'Security', Icon: ShieldCheck },
] as const;

const ADMIN_DASH_ITEMS = [
  { tab: 'courses', label: 'Courses', Icon: Layers },
  { tab: 'admin', label: 'Administration', Icon: BarChart3 },
  { tab: 'instructor', label: 'Assignments & Exams', Icon: GraduationCap },
  { tab: 'learning', label: 'My Learning', Icon: BookOpen },
  { tab: 'notifications', label: 'Notifications', Icon: Bell },
  { tab: 'profile', label: 'My Profile', Icon: User },
  { tab: 'security', label: 'Security', Icon: ShieldCheck },
] as const;

export default function Navbar({
  currentView,
  dashboardTab = 'courses',
  onDashboardTabChange,
  theme,
  onThemeToggle,
  onViewChange,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [companyOpen, setCompanyOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [industriesOpen, setIndustriesOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileCompanyOpen, setMobileCompanyOpen] = useState(false);
  const [mobileResourcesOpen, setMobileResourcesOpen] = useState(false);
  const [mobileIndustriesOpen, setMobileIndustriesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [mobileCurrencyOpen, setMobileCurrencyOpen] = useState(false);
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const [dashUnreadCount, setDashUnreadCount] = useState(0);
  const companyMenuRef = useRef<HTMLLIElement>(null);
  const resourcesMenuRef = useRef<HTMLLIElement>(null);
  const industriesMenuRef = useRef<HTMLLIElement>(null);
  const servicesMenuRef = useRef<HTMLLIElement>(null);
  const currencyMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const companyCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
const resourcesCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
const industriesCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
const servicesCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
const currencyCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
const profileCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

const openCompanyMenu = () => {
  if (companyCloseTimer.current) clearTimeout(companyCloseTimer.current);
  setCompanyOpen(true);
};
const closeCompanyMenuDelayed = () => {
  companyCloseTimer.current = setTimeout(() => setCompanyOpen(false), 50);
};
const openResourcesMenu = () => {
  if (resourcesCloseTimer.current) clearTimeout(resourcesCloseTimer.current);
  setResourcesOpen(true);
};
const closeResourcesMenuDelayed = () => {
  resourcesCloseTimer.current = setTimeout(() => setResourcesOpen(false), 50);
};
const openIndustriesMenu = () => {
  if (industriesCloseTimer.current) clearTimeout(industriesCloseTimer.current);
  setIndustriesOpen(true);
};
const closeIndustriesMenuDelayed = () => {
  industriesCloseTimer.current = setTimeout(() => setIndustriesOpen(false), 50);
};
const openServicesMenu = () => {
  if (servicesCloseTimer.current) clearTimeout(servicesCloseTimer.current);
  setServicesOpen(true);
};
const closeServicesMenuDelayed = () => {
  servicesCloseTimer.current = setTimeout(() => setServicesOpen(false), 50);
};
const openCurrencyMenu = () => {
  if (currencyCloseTimer.current) clearTimeout(currencyCloseTimer.current);
  setCurrencyOpen(true);
};
const closeCurrencyMenuDelayed = () => {
  currencyCloseTimer.current = setTimeout(() => setCurrencyOpen(false), 100);
};
const openProfileMenu = () => {
  if (profileCloseTimer.current) clearTimeout(profileCloseTimer.current);
  setProfileOpen(true);
};
const closeProfileMenuDelayed = () => {
  profileCloseTimer.current = setTimeout(() => setProfileOpen(false), 120);
};

  const { selectedCurrency, setCurrency } = useCurrency();
  const { user, logout } = useAuth();

  const handleLogoutClick = async () => {
    await logout();
    handleLinkClick('home');
  };



  useEffect(() => {
    let rafId = 0;
    const updateScrolled = () => {
      rafId = 0;
      const next = window.scrollY > 40;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    const handleScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScrolled);
    };
    updateScrolled();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) {
      setMobileCompanyOpen(false);
      setMobileResourcesOpen(false);
      setMobileIndustriesOpen(false);
      setMobileServicesOpen(false);
      setMobileCurrencyOpen(false);
      setMobileProfileOpen(false);
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (companyMenuRef.current && !companyMenuRef.current.contains(target)) {
        setCompanyOpen(false);
      }
      if (resourcesMenuRef.current && !resourcesMenuRef.current.contains(target)) {
        setResourcesOpen(false);
      }
      if (industriesMenuRef.current && !industriesMenuRef.current.contains(target)) {
        setIndustriesOpen(false);
      }
      if (servicesMenuRef.current && !servicesMenuRef.current.contains(target)) {
        setServicesOpen(false);
      }
      if (currencyMenuRef.current && !currencyMenuRef.current.contains(target)) {
        setCurrencyOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCompanyOpen(false);
        setResourcesOpen(false);
        setIndustriesOpen(false);
        setServicesOpen(false);
        setCurrencyOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const brandTextClass = theme === 'dark' ? 'text-white' : 'text-slate-900';
  const navItemClass = (active: boolean) =>
    `group relative flex h-9 items-center whitespace-nowrap rounded-lg px-2.5 text-[13px] transition-colors duration-150 ease-out 2xl:px-3 ${
      active
        ? 'font-bold text-[#582090] dark:text-[#c878f8]'
        : 'font-medium text-[#100820] hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8]'
    }`;
  const activeUnderline = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-2.5 -bottom-[1px] h-[2px] rounded-full bg-[#582090] dark:bg-[#c878f8]"
    />
  );
  const mobileNavItemClass = (active: boolean) =>
    `flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] transition-colors duration-150 ${
      active
        ? 'bg-[#f2ebf8] font-bold text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]'
        : 'font-semibold text-[#100820] hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-white'
    }`;
  const ctaButtonClass =
    'mvx-badge-white inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-4 text-[12.5px] font-bold tracking-[0.02em] text-white transition-all duration-200 hover:-translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#100820] cursor-pointer';
  const ctaButtonStyle = {
    background: '#582090',
    color: '#ffffff',
    boxShadow: '0 6px 18px -6px rgba(88, 32, 144, 0.5)',
  } as const;
  const iconButtonClass =
    'flex h-8.5 w-8.5 items-center justify-center rounded-full text-[#100820] transition-colors duration-150 hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8] cursor-pointer';
  const currencyButtonClass =
    'flex h-8.5 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-[#100820] transition-colors duration-150 hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8] cursor-pointer';

  const companyLinks = [
    { id: 'about', label: 'About Us' },
    { id: 'careers', label: 'Careers' },
    { id: 'achievements', label: 'Achievements' },
  ];

  const resourceLinks = [
    { id: 'blog', label: 'Blog' },
    { id: 'faq', label: 'FAQ' },
    { id: 'whitepaper', label: 'White Paper' },
  ];

  const serviceLinks = SERVICES.map((cat) => ({ id: cat.label, label: cat.label }));

  const industryLinks = [
    { id: 'hospitality-tourism', label: 'Hospitality & Tourism' },
    { id: 'e-commerce', label: 'E-Commerce' },
    { id: 'healthcare', label: 'Healthcare' },
    { id: 'startup-saas', label: 'Startup & SaaS' },
    { id: 'real-estate', label: 'Real Estate' },
    { id: 'manufacturing-industrial', label: 'Manufacturing & Industrial' },
    { id: 'logistics-supply-chain', label: 'Logistics & Supply Chain' },
    { id: 'professional-services', label: 'Professional Services' },
    { id: 'retail-consumer', label: 'Retail & Consumer' },
    { id: 'ai-automation', label: 'AI & Automation' },
  ];

  const handleDashboardLinkClick = (tab: string) => {
    onViewChange('dashboard', tab);
    setMobileMenuOpen(false);
    setCompanyOpen(false);
    setResourcesOpen(false);
    setIndustriesOpen(false);
    setServicesOpen(false);
    setCurrencyOpen(false);
    setProfileOpen(false);
    setMobileCompanyOpen(false);
    setMobileResourcesOpen(false);
    setMobileIndustriesOpen(false);
    setMobileServicesOpen(false);
    setMobileCurrencyOpen(false);
    setMobileProfileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLinkClick = (viewId: string) => {
    onViewChange(viewId);
    setMobileMenuOpen(false);
    setCompanyOpen(false);
    setResourcesOpen(false);
    setIndustriesOpen(false);
    setServicesOpen(false);
    setCurrencyOpen(false);
    setProfileOpen(false);
    setMobileCompanyOpen(false);
    setMobileResourcesOpen(false);
    setMobileIndustriesOpen(false);
    setMobileServicesOpen(false);
    setMobileCurrencyOpen(false);
    setMobileProfileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMobileMenuToggle = () => {
    setMobileMenuOpen((value) => !value);
    setCompanyOpen(false);
    setResourcesOpen(false);
    setIndustriesOpen(false);
    setServicesOpen(false);
    setCurrencyOpen(false);
  };

  const handleIndustryLinkClick = (slug: string) => {
    onViewChange('industries', slug);
    setMobileMenuOpen(false);
    setCompanyOpen(false);
    setResourcesOpen(false);
    setIndustriesOpen(false);
    setServicesOpen(false);
    setCurrencyOpen(false);
    setMobileCompanyOpen(false);
    setMobileResourcesOpen(false);
    setMobileIndustriesOpen(false);
    setMobileServicesOpen(false);
    setMobileCurrencyOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Navigating straight into a specific service subsection: mirrors handleIndustryLinkClick,
  // and lets ServicesSection scroll to + auto-open that exact category (see initialCategoryLabel).
  const handleServiceLinkClick = (categoryLabel: string) => {
    onViewChange('services', categoryLabel);
    setMobileMenuOpen(false);
    setCompanyOpen(false);
    setResourcesOpen(false);
    setIndustriesOpen(false);
    setServicesOpen(false);
    setCurrencyOpen(false);
    setMobileCompanyOpen(false);
    setMobileResourcesOpen(false);
    setMobileIndustriesOpen(false);
    setMobileServicesOpen(false);
    setMobileCurrencyOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleCompanyMenu = () => {
    setCompanyOpen((value) => !value);
    setResourcesOpen(false);
    setIndustriesOpen(false);
    setServicesOpen(false);
  };

  const toggleResourcesMenu = () => {
    setResourcesOpen((value) => !value);
    setCompanyOpen(false);
    setIndustriesOpen(false);
    setServicesOpen(false);
  };

  const solidNavBg = theme === 'dark' ? '#100820' : '#ffffff';
  const dropdownSurfaceStyle = { backgroundColor: solidNavBg, zIndex: 95 } as const;
  const dropdownPanel = 'mvx-nav-dropdown absolute left-0 top-full z-[95] mt-1.5 w-52 overflow-hidden rounded-xl border border-[#dfd8ec] bg-white shadow-[0_18px_40px_rgba(16,8,32,0.16)] dark:border-[#2c2044] dark:bg-[#100820]';
  const industriesDropdownPanel = 'mvx-nav-dropdown absolute left-0 top-full z-[95] mt-1.5 w-64 overflow-hidden rounded-xl border border-[#dfd8ec] bg-white shadow-[0_18px_40px_rgba(16,8,32,0.16)] dark:border-[#2c2044] dark:bg-[#100820]';
  const servicesDropdownPanel = 'mvx-nav-dropdown absolute left-0 top-full z-[95] mt-1.5 w-64 overflow-hidden rounded-xl border border-[#dfd8ec] bg-white shadow-[0_18px_40px_rgba(16,8,32,0.16)] dark:border-[#2c2044] dark:bg-[#100820]';
  const dropdownPanelRight = 'mvx-nav-dropdown absolute right-0 top-full z-[95] mt-1.5 w-52 overflow-hidden rounded-xl border border-[#dfd8ec] bg-white shadow-[0_18px_40px_rgba(16,8,32,0.16)] dark:border-[#2c2044] dark:bg-[#100820]';

  const isDashboardMode = currentView === 'dashboard' && Boolean(user);

  useEffect(() => {
    if (!isDashboardMode || !user) return;
    let active = true;
    const loadUnread = () => {
      fetch('/api/lms/notifications', { credentials: 'include' })
        .then((res) => (res.ok ? res.json() : null))
        .then((d) => {
          if (active && d) setDashUnreadCount(Number(d.unreadCount || 0));
        })
        .catch(() => {});
    };
    loadUnread();
    const onNotifUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ unreadCount?: number }>).detail;
      if (typeof detail?.unreadCount === 'number') setDashUnreadCount(detail.unreadCount);
      else loadUnread();
    };
    window.addEventListener('mvx-notifications-updated', onNotifUpdate);
    return () => {
      active = false;
      window.removeEventListener('mvx-notifications-updated', onNotifUpdate);
    };
  }, [isDashboardMode, user?.id]);

  const handleDashboardSelect = (tab: string) => {
    if (onDashboardTabChange) onDashboardTabChange(tab);
    else onViewChange('dashboard', tab);
    setMobileMenuOpen(false);
    setProfileOpen(false);
    setMobileProfileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isDashboardMode && user) {
    const visibleDashItems =
      user.role === 'admin'
        ? ADMIN_DASH_ITEMS
        : user.role === 'instructor'
        ? INSTRUCTOR_DASH_ITEMS
        : STUDENT_DASH_ITEMS;
    const activeTab = visibleDashItems.some((i) => i.tab === dashboardTab) ? dashboardTab : 'courses';
    const firstNameUpper = (user.name.trim().split(/\s+/)[0] || 'LEARNER').toUpperCase();
    return (
      <nav
        id="main-nav"
        style={{ backgroundColor: solidNavBg }}
        className="fixed inset-x-0 top-0 z-[75] h-14 border-b border-[#dfd8ec] bg-white dark:border-[#2c2044] dark:bg-[#100820]"
        aria-label="Dashboard Navigation"
      >
        <div className="flex h-full w-full items-center justify-between gap-3 px-3 sm:px-5">
          {/* Left: Mobile Sidebar Toggle + Brand + Active Track Pill */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('mvx-toggle-lms-sidebar'))}
              className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              aria-label="Toggle dashboard sidebar"
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              onClick={() => handleDashboardSelect('courses')}
              className="group flex min-w-0 shrink-0 items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/50 rounded-lg cursor-pointer"
              aria-label="MaVionix India Private Limited Dashboard"
            >
              <img
                src="/mavionix-logo.png"
                alt="MaVionix India Private Limited logo"
                className="h-8 w-8 shrink-0 rounded-full object-contain object-center shadow-[0_2px_10px_rgba(109,40,217,0.22)] ring-1 ring-slate-200 dark:ring-white/15"
              />
              <span className="flex flex-col items-start leading-none min-w-0">
                <span className={`truncate text-[15px] sm:text-base font-black tracking-[0.01em] leading-none ${brandTextClass}`}>
                  MaVionix<span className="ml-0.5 text-purple-600 dark:text-purple-400">.</span>
                </span>
                <span className="mt-0.5 whitespace-nowrap text-[8px] font-bold uppercase tracking-[0.08em] text-[#582090]/90 dark:text-[#d8b4fe]/90 leading-none">
                  India Private Limited
                </span>
              </span>
            </button>
          </div>

          {/* Right Controls: Notifications Bell + Theme + Greeting & Profile Dropdown */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => handleDashboardSelect('notifications')}
              className={`relative ${iconButtonClass} ${
                activeTab === 'notifications'
                  ? 'border-purple-400 bg-purple-50 text-[#582090] dark:border-[#b85ee6]/55 dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                  : ''
              }`}
              aria-label={dashUnreadCount > 0 ? `Notifications (${dashUnreadCount} unread)` : 'Notifications'}
              title="Notifications"
            >
              <Bell size={15} />
              {dashUnreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9.5px] font-black leading-none text-white ring-2 ring-white dark:ring-[#0b1020]">
                  {dashUnreadCount > 99 ? '99+' : dashUnreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onThemeToggle}
              className={iconButtonClass}
              id="theme_button"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <div
              ref={profileMenuRef}
              className="relative shrink-0 hidden sm:block"
              onMouseEnter={openProfileMenu}
              onMouseLeave={closeProfileMenuDelayed}
            >
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
                className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-2 pr-1.5 text-[12px] font-bold text-slate-900 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <span className="max-w-[130px] truncate tracking-[0.03em]">
                  Hi, {firstNameUpper}
                </span>
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-purple-400/60 shrink-0"
                  />
                ) : (
                  <span
                    className="mvx-badge-white flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-black uppercase"
                    style={{ background: '#582090', color: '#ffffff' }}
                    aria-hidden="true"
                  >
                    {(user.name.trim()[0] || 'U').toUpperCase()}
                  </span>
                )}
                <ChevronDown size={13} className={`text-slate-500 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
              </button>

              <div
                role="menu"
                aria-label="Profile options"
                style={dropdownSurfaceStyle}
                className={`mvx-nav-dropdown absolute right-0 top-full z-[95] mt-2 w-60 overflow-hidden rounded-2xl border border-[#dfd8ec] bg-white shadow-[0_20px_48px_rgba(16,8,32,0.18)] transition-[opacity,transform,visibility] duration-150 dark:border-[#2c2044] dark:bg-[#100820] ${
                  profileOpen ? 'visible pointer-events-auto translate-y-0 opacity-100' : 'invisible pointer-events-none -translate-y-1 opacity-0'
                }`}
              >
                <div className="flex items-center gap-2.5 border-b border-slate-100 px-3.5 py-3 dark:border-white/10">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-purple-400/50"
                    />
                  ) : (
                    <span
                      className="mvx-badge-white flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black uppercase"
                      style={{ background: '#582090', color: '#ffffff' }}
                    >
                      {(user.name.trim()[0] || 'U').toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-slate-950 dark:text-white leading-tight">
                      {user.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                      {user.email}
                    </p>
                  </div>
                </div>
                <div className="p-1.5 space-y-0.5">
                  {visibleDashItems
                    .filter((item) => ['profile', 'edit-profile', 'certificates', 'security', 'settings'].includes(item.tab))
                    .map(({ tab, label, Icon }) => (
                      <button
                        key={tab}
                        type="button"
                        role="menuitem"
                        onClick={() => handleDashboardSelect(tab)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-semibold transition-colors cursor-pointer ${
                          activeTab === tab
                            ? 'bg-purple-50 text-[#582090] dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                            : 'text-slate-700 hover:bg-purple-50 hover:text-[#582090] dark:text-slate-200 dark:hover:bg-purple-500/15 dark:hover:text-[#e9d5ff]'
                        }`}
                      >
                        <Icon size={14} className="shrink-0 text-purple-600 dark:text-[#d8b4fe]" />
                        {label}
                      </button>
                    ))}
                </div>
                <div className="border-t border-slate-100 p-1.5 dark:border-white/10">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogoutClick}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-bold text-rose-700 transition-colors hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <LogOut size={14} className="shrink-0" />
                    Log Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav
      id="main-nav"
      style={{ backgroundColor: solidNavBg }}
      className={`fixed inset-x-0 top-0 z-[75] h-[60px] border-b transition-shadow duration-200 ${
        scrolled
          ? 'border-[#dfd8ec] bg-white shadow-[0_8px_24px_rgba(16,8,32,0.12)] dark:border-[#2c2044] dark:bg-[#100820]'
          : 'border-[#dfd8ec] bg-white dark:border-[#2c2044] dark:bg-[#100820]'
      }`}
      aria-label="Main Navigation"
    >
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <button
          onClick={() => handleLinkClick('home')}
          className="group flex min-w-0 shrink-0 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/50 cursor-pointer"
          aria-label="MaVionix India Private Limited Home page"
        >
          <img
            src="/mavionix-logo.png"
            alt="MaVionix India Private Limited logo"
            className="h-8 w-8 shrink-0 rounded-xl object-contain object-center shadow-[0_4px_14px_rgba(109,40,217,0.2)]"
          />
          <span className="flex flex-col items-start leading-none min-w-0">
            <span className={`truncate text-[16px] font-black tracking-[0.015em] leading-none ${brandTextClass}`}>
              MaVionix<span className="ml-0.5 text-purple-600 dark:text-purple-400">.</span>
            </span>
            <span className="mt-0.5 whitespace-nowrap text-[8px] font-bold uppercase tracking-[0.08em] text-[#582090]/90 dark:text-[#d8b4fe]/90 leading-none">
              India Private Limited
            </span>
          </span>
        </button>

        {/* Center: Primary Links */}
        <ul
          className="hidden xl:flex min-w-0 flex-1 items-center justify-center gap-0.5 2xl:gap-1.5"
          role="menubar"
        >
          <li role="none" className="shrink-0">
            <button onClick={() => handleLinkClick('home')} role="menuitem" className={navItemClass(currentView === 'home')} aria-current={currentView === 'home' ? 'page' : undefined}>
              Home
              {currentView === 'home' && activeUnderline}
            </button>
          </li>
          <li role="none" className="shrink-0">
            <button onClick={() => handleLinkClick('courses')} role="menuitem" className={navItemClass(currentView === 'courses')} aria-current={currentView === 'courses' ? 'page' : undefined}>
              Courses
              {currentView === 'courses' && activeUnderline}
            </button>
          </li>
          <li role="none" ref={servicesMenuRef} className="relative shrink-0" onMouseEnter={openServicesMenu} onMouseLeave={closeServicesMenuDelayed}>
            <button
              onClick={() => handleLinkClick('services')}
              role="menuitem"
              className={navItemClass(currentView === 'services')}
              aria-haspopup="menu"
              aria-expanded={servicesOpen}
              aria-current={currentView === 'services' ? 'page' : undefined}
            >
              Services
              <ChevronDown size={13} className={`ml-1 inline-block text-slate-400 transition-transform duration-150 ${servicesOpen ? 'rotate-180 text-purple-600 dark:text-[#d8b4fe]' : ''}`} />
              {currentView === 'services' && activeUnderline}
            </button>
            <div
              role="menu"
              style={dropdownSurfaceStyle}
              className={`${servicesDropdownPanel} transition-[opacity,transform,visibility] duration-150 ${servicesOpen ? 'visible pointer-events-auto translate-y-0 opacity-100' : 'invisible pointer-events-none -translate-y-1 opacity-0'}`}
            >
              <div className="max-h-[min(440px,calc(100vh-92px))] overflow-y-auto p-1.5 space-y-0.5">
                {serviceLinks.map((link) => (
                  <button
                    key={link.id}
                    role="menuitem"
                    onClick={() => handleServiceLinkClick(link.id)}
                    className="flex w-full items-center rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[#100820] transition-colors hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8] cursor-pointer"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
          </li>
          <li role="none" ref={industriesMenuRef} className="relative shrink-0" onMouseEnter={openIndustriesMenu} onMouseLeave={closeIndustriesMenuDelayed}>
            <button
              onClick={() => handleLinkClick('industries')}
              role="menuitem"
              className={navItemClass(currentView === 'industries')}
              aria-haspopup="menu"
              aria-expanded={industriesOpen}
              aria-current={currentView === 'industries' ? 'page' : undefined}
            >
              Industries
              <ChevronDown size={13} className={`ml-1 inline-block text-slate-400 transition-transform duration-150 ${industriesOpen ? 'rotate-180 text-purple-600 dark:text-[#d8b4fe]' : ''}`} />
              {currentView === 'industries' && activeUnderline}
            </button>
            <div
              role="menu"
              style={dropdownSurfaceStyle}
              className={`${industriesDropdownPanel} transition-[opacity,transform,visibility] duration-150 ${industriesOpen ? 'visible pointer-events-auto translate-y-0 opacity-100' : 'invisible pointer-events-none -translate-y-1 opacity-0'}`}
            >
              <div className="max-h-[min(440px,calc(100vh-92px))] overflow-y-auto p-1.5 space-y-0.5">
                {industryLinks.map((link) => (
                  <button
                    key={link.id}
                    role="menuitem"
                    onClick={() => handleIndustryLinkClick(link.id)}
                    className="flex w-full items-center rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[#100820] transition-colors hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8] cursor-pointer"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
          </li>
          <li role="none" className="shrink-0">
            <button onClick={() => handleLinkClick('portfolio')} role="menuitem" className={navItemClass(currentView === 'portfolio')} aria-current={currentView === 'portfolio' ? 'page' : undefined}>
              Portfolio
              {currentView === 'portfolio' && activeUnderline}
            </button>
          </li>
          <li role="none" ref={companyMenuRef} className="relative shrink-0" onMouseEnter={openCompanyMenu} onMouseLeave={closeCompanyMenuDelayed}>
            <button
              onClick={toggleCompanyMenu}
              role="menuitem"
              className={navItemClass(currentView === 'about' || currentView === 'careers' || currentView === 'achievements')}
              aria-haspopup="menu"
              aria-expanded={companyOpen}
            >
              Company
              <ChevronDown size={13} className={`ml-1 inline-block text-slate-400 transition-transform duration-150 ${companyOpen ? 'rotate-180 text-purple-600 dark:text-[#d8b4fe]' : ''}`} />
              {(currentView === 'about' || currentView === 'careers' || currentView === 'achievements') && activeUnderline}
            </button>
            <div
              role="menu"
              style={dropdownSurfaceStyle}
              className={`${dropdownPanel} transition-[opacity,transform,visibility] duration-150 ${companyOpen ? 'visible pointer-events-auto translate-y-0 opacity-100' : 'invisible pointer-events-none -translate-y-1 opacity-0'}`}
            >
              <div className="p-1.5 space-y-0.5">
                {companyLinks.map((link) => (
                  <button
                    key={link.id}
                    role="menuitem"
                    onClick={() => handleLinkClick(link.id)}
                    className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                      currentView === link.id
                        ? 'bg-[#f2ebf8] font-bold text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]'
                        : 'font-medium text-[#100820] hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8]'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
          </li>
          <li role="none" ref={resourcesMenuRef} className="relative shrink-0" onMouseEnter={openResourcesMenu} onMouseLeave={closeResourcesMenuDelayed}>
            <button
              onClick={toggleResourcesMenu}
              role="menuitem"
              className={navItemClass(currentView === 'blog' || currentView === 'faq' || currentView === 'whitepaper')}
              aria-haspopup="menu"
              aria-expanded={resourcesOpen}
            >
              Resources
              <ChevronDown size={13} className={`ml-1 inline-block text-slate-400 transition-transform duration-150 ${resourcesOpen ? 'rotate-180 text-purple-600 dark:text-[#d8b4fe]' : ''}`} />
              {(currentView === 'blog' || currentView === 'faq' || currentView === 'whitepaper') && activeUnderline}
            </button>
            <div
              role="menu"
              style={dropdownSurfaceStyle}
              className={`${dropdownPanel} transition-[opacity,transform,visibility] duration-150 ${resourcesOpen ? 'visible pointer-events-auto translate-y-0 opacity-100' : 'invisible pointer-events-none -translate-y-1 opacity-0'}`}
            >
              <div className="p-1.5 space-y-0.5">
                {resourceLinks.map((link) => (
                  <button
                    key={link.id}
                    role="menuitem"
                    onClick={() => handleLinkClick(link.id)}
                    className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                      currentView === link.id
                        ? 'bg-[#f2ebf8] font-bold text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]'
                        : 'font-medium text-[#100820] hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8]'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
          </li>
        </ul>

        {/* Right: Utilities + Contact + Get Started */}
        <div className="hidden xl:flex shrink-0 items-center gap-1">
          <div
            ref={currencyMenuRef}
            className="relative shrink-0"
            onMouseEnter={openCurrencyMenu}
            onMouseLeave={closeCurrencyMenuDelayed}
          >
            <button
              onClick={() => setCurrencyOpen((value) => !value)}
              className={currencyButtonClass}
              aria-haspopup="menu"
              aria-expanded={currencyOpen}
              aria-label={`Currency: ${selectedCurrency.name}. Click to change.`}
            >
              <Globe size={14} className="text-slate-500 dark:text-slate-400" />
              <span>{selectedCurrency.code}</span>
              <ChevronDown size={11} className={`text-slate-400 transition-transform duration-150 ${currencyOpen ? 'rotate-180' : ''}`} />
            </button>
            <div
              role="menu"
              style={dropdownSurfaceStyle}
              className={`${dropdownPanelRight} max-h-[min(380px,calc(100vh-92px))] overflow-y-auto transition-[opacity,transform,visibility] duration-150 ${
                currencyOpen ? 'visible pointer-events-auto translate-y-0 opacity-100' : 'invisible pointer-events-none -translate-y-1 opacity-0'
              }`}
            >
              <div className="p-1.5 space-y-0.5">
                {SUPPORTED_CURRENCIES.map((currency) => (
                  <button
                    key={currency.code}
                    onClick={() => {
                      setCurrency(currency.code);
                      setCurrencyOpen(false);
                    }}
                    role="menuitem"
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[13px] transition-colors cursor-pointer ${
                      selectedCurrency.code === currency.code
                        ? 'bg-[#f2ebf8] font-bold text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]'
                        : 'font-medium text-[#100820] hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8]'
                    }`}
                  >
                    <span>{currency.code}</span>
                    <span className="text-xs text-[#685b7d] dark:text-slate-400">{currency.symbol.trim()}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={onThemeToggle}
            className={iconButtonClass}
            id="theme_button"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <span className="mx-1.5 h-5 w-px bg-slate-200 dark:bg-white/15" aria-hidden="true" />

          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className={`inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors cursor-pointer ${
              currentView === 'contact'
                ? 'bg-[#f2ebf8] text-[#582090] dark:bg-[#181028] dark:text-[#c878f8]'
                : 'text-[#100820] hover:bg-[#f2ebf8] hover:text-[#582090] dark:text-slate-200 dark:hover:bg-[#181028] dark:hover:text-[#c878f8]'
            }`}
            aria-label="Contact MaVionix India Private Limited"
          >
            Contact
          </button>

          <button
            type="button"
            onClick={() => handleLinkClick('get-started')}
            style={ctaButtonStyle}
            className={`${ctaButtonClass} ${
              currentView === 'get-started' || currentView === 'login' || currentView === 'signup'
                ? 'ring-2 ring-purple-400/70 ring-offset-2 ring-offset-white dark:ring-offset-slate-950'
                : ''
            }`}
            aria-label="Get Started with MaVionix Academy"
          >
            <span>Get Started</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Mobile / Tablet Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 xl:hidden">
          <button
            onClick={onThemeToggle}
            className={`${iconButtonClass} hidden sm:flex`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            onClick={handleMobileMenuToggle}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-purple-50 hover:text-[#582090] focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-x-0 bottom-0 top-[calc(60px+env(safe-area-inset-top))] z-[80] bg-[#100820]/60 transition-opacity duration-200 xl:hidden ${
          mobileMenuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div
        id="mobile-navigation"
        style={{ backgroundColor: theme === 'dark' ? '#100820' : '#ffffff' }}
        className={`fixed right-0 top-[calc(60px+env(safe-area-inset-top))] z-[81] h-[calc(100dvh-60px-env(safe-area-inset-top))] w-full max-w-[340px] overflow-hidden border-l border-[#dfd8ec] shadow-[-16px_16px_42px_rgba(16,8,32,0.22)] transition-transform duration-250 ease-out dark:border-[#2c2044] xl:hidden ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-600 dark:text-slate-300 whitespace-nowrap">
            <Sparkles size={13} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
            Navigation
          </div>
          <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-bold text-[#582090] dark:bg-purple-500/15 dark:text-[#d8b4fe]">
            Menu
          </span>
        </div>
        <div className="flex h-[calc(100%-49px)] flex-col overflow-y-auto overscroll-contain p-4 [scrollbar-gutter:stable] [-webkit-overflow-scrolling:touch]">
          <ul className="space-y-2 pb-5" role="menu">
            <li role="none">
              <button onClick={() => handleLinkClick('home')} role="menuitem" aria-current={currentView === 'home' ? 'page' : undefined} className={mobileNavItemClass(currentView === 'home')}>
                Home
              </button>
            </li>
            <li role="none">
              <button onClick={() => handleLinkClick('courses')} role="menuitem" aria-current={currentView === 'courses' ? 'page' : undefined} className={mobileNavItemClass(currentView === 'courses')}>
                Courses
              </button>
            </li>
            <li role="none">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleLinkClick('services')}
                  role="menuitem"
                  aria-current={currentView === 'services' ? 'page' : undefined}
                  className={`${mobileNavItemClass(currentView === 'services')} flex-1`}
                >
                  Services
                </button>
                <button
                  onClick={() => setMobileServicesOpen((value) => !value)}
                  aria-expanded={mobileServicesOpen}
                  aria-controls="mobile-services"
                  aria-label="Toggle services subsections"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900/80 dark:hover:text-white"
                >
                  <ChevronDown size={14} className={`transition-transform duration-200 ${mobileServicesOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              <div id="mobile-services" className={`overflow-hidden transition-all duration-300 ${mobileServicesOpen ? 'max-h-[520px] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pb-2 pl-4 pr-2 max-h-72 overflow-y-auto">
                  {serviceLinks.map((link) => (
                    <button
                      key={link.id}
                      onClick={() => handleServiceLinkClick(link.id)}
                      className="w-full text-left rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900/40 dark:hover:text-white"
                    >
                      {link.label}
                    </button>
                  ))}
                </div>
              </div>
            </li>
            <li role="none">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleLinkClick('industries')}
                  role="menuitem"
                  aria-current={currentView === 'industries' ? 'page' : undefined}
                  className={`${mobileNavItemClass(currentView === 'industries')} flex-1`}
                >
                  Industries
                </button>
                <button
                  onClick={() => setMobileIndustriesOpen((value) => !value)}
                  aria-expanded={mobileIndustriesOpen}
                  aria-controls="mobile-industries"
                  aria-label="Toggle industries subsections"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900/80 dark:hover:text-white"
                >
                  <ChevronDown size={14} className={`transition-transform duration-200 ${mobileIndustriesOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              <div id="mobile-industries" className={`overflow-hidden transition-all duration-300 ${mobileIndustriesOpen ? 'max-h-[520px] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pb-2 pl-4 pr-2 max-h-72 overflow-y-auto">
                  {industryLinks.map((link) => (
                    <button
                      key={link.id}
                      onClick={() => handleIndustryLinkClick(link.id)}
                      className="w-full text-left rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900/40 dark:hover:text-white"
                    >
                      {link.label}
                    </button>
                  ))}
                </div>
              </div>
            </li>
            <li role="none">
              <button onClick={() => handleLinkClick('portfolio')} role="menuitem" aria-current={currentView === 'portfolio' ? 'page' : undefined} className={mobileNavItemClass(currentView === 'portfolio')}>
                Portfolio
              </button>
            </li>

            <li role="none" className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-900">
              <button
                onClick={() => setMobileCompanyOpen((value) => !value)}
                role="menuitem"
                aria-expanded={mobileCompanyOpen}
                aria-controls="mobile-company"
                className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold tracking-[0.02em] text-slate-700 transition-all duration-200 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900/80 dark:hover:text-white"
              >
                <span>Company</span>
                <ChevronDown size={14} className={`transition-transform duration-200 ${mobileCompanyOpen ? 'rotate-180' : ''}`} />
              </button>
              <div id="mobile-company" className={`overflow-hidden transition-all duration-300 ${mobileCompanyOpen ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pb-2 pl-4 pr-2">
                  {companyLinks.map((link) => (
                    <button
                      key={link.id}
                      onClick={() => handleLinkClick(link.id)}
                      className={`w-full text-left rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                        currentView === link.id
                          ? 'bg-purple-50 text-[#582090] dark:bg-purple-500/12 dark:text-[#d8b4fe]'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900/40 dark:hover:text-white'
                      }`}
                    >
                      {link.label}
                    </button>
                  ))}
                </div>
              </div>
            </li>

            <li role="none">
              <button
                onClick={() => setMobileResourcesOpen((value) => !value)}
                role="menuitem"
                aria-expanded={mobileResourcesOpen}
                aria-controls="mobile-resources"
                className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold tracking-[0.02em] text-slate-700 transition-all duration-200 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900/80 dark:hover:text-white"
              >
                <span>Resources</span>
                <ChevronDown size={14} className={`transition-transform duration-200 ${mobileResourcesOpen ? 'rotate-180' : ''}`} />
              </button>
              <div id="mobile-resources" className={`overflow-hidden transition-all duration-300 ${mobileResourcesOpen ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pb-2 pl-4 pr-2">
                  {resourceLinks.map((link) => (
                    <button
                      key={link.id}
                      onClick={() => handleLinkClick(link.id)}
                      className={`w-full text-left rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                        currentView === link.id
                          ? 'bg-purple-50 text-[#582090] dark:bg-purple-500/12 dark:text-[#d8b4fe]'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900/40 dark:hover:text-white'
                      }`}
                    >
                      {link.label}
                    </button>
                  ))}
                </div>
              </div>
            </li>

            <li role="none" className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-900">
              <button
                onClick={() => setMobileCurrencyOpen((value) => !value)}
                role="menuitem"
                aria-expanded={mobileCurrencyOpen}
                aria-controls="mobile-currency"
                className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold tracking-[0.02em] text-slate-700 transition-all duration-200 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900/80 dark:hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Globe size={14} className="text-slate-500 dark:text-slate-400" />
                  Currency
                  <span className="text-xs font-semibold text-[#582090] dark:text-[#d8b4fe]">
                    {selectedCurrency.code}
                  </span>
                </span>
                <ChevronDown size={14} className={`transition-transform duration-200 ${mobileCurrencyOpen ? 'rotate-180' : ''}`} />
              </button>
              <div id="mobile-currency" className={`overflow-hidden transition-all duration-300 ${mobileCurrencyOpen ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pb-2 pl-4 pr-2 max-h-56 overflow-y-auto">
                  {SUPPORTED_CURRENCIES.map((currency) => (
                    <button
                      key={currency.code}
                      onClick={() => setCurrency(currency.code)}
                      className={`flex w-full items-center justify-between rounded-xl px-4 py-2 text-left text-sm transition-all cursor-pointer ${
                        selectedCurrency.code === currency.code
                          ? 'bg-purple-50 font-bold text-[#582090] dark:bg-purple-500/15 dark:text-[#d8b4fe]'
                          : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
                      }`}
                    >
                      <span>{currency.code}</span>
                      <span className="text-xs text-slate-400 dark:text-slate-400">{currency.symbol.trim()}</span>
                    </button>
                  ))}
                </div>
              </div>
            </li>

            <li role="none" className="pt-4 border-t border-slate-100 dark:border-white/10 space-y-2.5">
              <button
                type="button"
                onClick={() => handleLinkClick('get-started')}
                role="menuitem"
                style={ctaButtonStyle}
                className={`${ctaButtonClass} h-11 w-full text-[13.5px] ${
                  currentView === 'get-started' || currentView === 'login' || currentView === 'signup'
                    ? 'ring-2 ring-purple-400/70 ring-offset-2 ring-offset-white dark:ring-offset-slate-950'
                    : ''
                }`}
              >
                <span>Get Started</span>
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('contact')}
                role="menuitem"
                className={`flex h-11 w-full items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-[13px] font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-white/20 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 cursor-pointer ${
                  currentView === 'contact' ? 'border-[#582090] text-[#582090] dark:border-[#b85ee6]/55 dark:text-[#d8b4fe]' : ''
                }`}
              >
                Contact
              </button>
            </li>

            <li role="none" className="pt-4 border-t border-slate-100 dark:border-slate-900">
              <button
                onClick={onThemeToggle}
                role="menuitem"
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-left text-[15px] font-semibold tracking-[0.02em] text-slate-700 transition-all duration-200 hover:bg-slate-200 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-950"
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                <span className="text-sm font-bold">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </li>
          </ul>

          <div className="mt-auto flex justify-center text-center text-xs text-slate-400 dark:text-slate-600 border-t border-slate-100 dark:border-slate-900 pt-4 pb-3">
            MaVionix India Private Limited
            <br />
            A-1/86, Sector-17, <br /> Rohini, Delhi - 110085
          </div>
        </div>
      </div>
    </nav>
  );
}
