import React, { useState, useEffect, Suspense } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomeSection from './components/HomeSection';
import AboutSection from './components/AboutSection';
import ServicesSection from './components/ServicesSection';
import FAQSection from './components/FAQSection';
import ContactSection from './components/ContactSection';
import BlogSection from './components/BlogSection';
import CareersSection from './components/CareersSection';
import AchievementsSection from './components/AchievementsSection';
import WhitePaperSection from './components/WhitePaperSection';
import PortfolioSection from './components/PortfolioSection';
import IndustriesSection from './components/IndustriesSection';
import AuthPage from './components/AuthPage';
import DashboardPage from './components/DashboardPage';
import AdminLoginPage from './components/AdminLoginPage';
import AdminDashboardPage, { type AdminPortalSection } from './components/AdminDashboardPage';
import WorkspaceBackground from './components/WorkspaceBackground';
import CoursesCatalogPage from './components/lms/CoursesCatalogPage';
import VerifyCertificatePage from './components/lms/VerifyCertificatePage';
import PaymentStatusPage from './components/lms/PaymentStatusPage';
import GetStartedPage from './components/GetStartedPage';
import { AuthProvider } from './context/AuthContext';
import CookieConsent from "./components/CookieConsent";
import ScrollProgressBar from './components/interactive/ScrollProgressBar';
import CommandPalette from './components/interactive/CommandPalette';
import CookiePolicy from '@/public/Pages/CookiePolicy';
import TermsOfEngagement from '@/public/Pages/TermsOfEngagement';
import TermsAndConditions from '@/public/Pages/TermsAndConditions';
import PrivacyPrinciples from '@/public/Pages/PrivacyPrinciples';
import ProfessionalDisclaimer from '@/public/Pages/ProfessionalDisclaimer';

// Lazy load AI Assistant and 3D WebGL scene to keep initial bundle lean
const AIAssistant = React.lazy(() => import('./components/AIAssistant'));
const GlobalScene3D = React.lazy(() => import('./components/three/GlobalScene3D'));

type ThemeMode = 'light' | 'dark';
const VALID_VIEWS = new Set([
  'home', 'courses', 'about', 'services', 'industries', 'portfolio', 'blog', 'careers',
  'achievements', 'faq', 'whitepaper', 'contact', 'get-started', 'login', 'signup', 'dashboard',
  'admin-login', 'admin-dashboard',
  'verify-certificate', 'payments-success', 'payments-failed', 'payments-pending',
  'cookie-policy', 'terms-of-engagement', 'terms-and-conditions', 'privacy-principles',
  'professional-disclaimer',
]);

const getInitialViewFromLocation = () => {
  if (typeof window === 'undefined') return 'home';
  const hashRaw = window.location.hash.replace(/^#/, '').split('?')[0];
  if (hashRaw) {
    const [view] = hashRaw.split('/');
    if (view === 'payments' && hashRaw.includes('/')) {
      const sub = hashRaw.split('/')[1];
      if (sub === 'success' || sub === 'failed' || sub === 'pending') {
        return `payments-${sub}`;
      }
    }
    if (view === 'crm' || view === 'admin' || view === 'admin-dashboard') {
      return 'admin-dashboard';
    }
    if (view === 'admin-login') {
      return 'admin-login';
    }
    if (view === 'my-learning' || view === 'assignments' || view === 'payments') {
      return 'dashboard';
    }
    if (VALID_VIEWS.has(view)) return view;
  }
  const p = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (p === 'courses') return 'courses';
  if (p === 'verify-certificate') return 'verify-certificate';
  if (p === 'payments/success') return 'payments-success';
  if (p === 'payments/failed') return 'payments-failed';
  if (p === 'payments/pending') return 'payments-pending';
  if (p === 'crm' || p === 'admin' || p === 'admin-dashboard') return 'admin-dashboard';
  if (p === 'admin-login') return 'admin-login';
  if (p === 'my-learning' || p === 'assignments' || p === 'payments') return 'dashboard';
  if (p === 'get-started' || p === 'login' || p === 'signup' || p === 'dashboard') return p;
  return 'home';
};

const getViewFromHash = () => getInitialViewFromLocation();

const getIndustrySlugFromHash = () => {
  if (typeof window === 'undefined') return null;
  const hashView = window.location.hash.replace(/^#/, '').split('?')[0];
  const [view, slug] = hashView.split('/');
  return view === 'industries' && slug ? slug : null;
};

const VALID_DASHBOARD_TABS = new Set([
  'courses', 'learning', 'payments', 'notifications', 'profile',
  'edit-profile', 'certificates', 'security', 'settings', 'instructor',
]);
const VALID_ADMIN_SECTIONS = new Set<AdminPortalSection>([
  'crm-all', 'crm-query', 'crm-contact', 'crm-academy', 'platform',
]);
const getAdminSectionFromHash = (): AdminPortalSection => {
  if (typeof window === 'undefined') return 'crm-all';
  const hashRaw = window.location.hash.replace(/^#/, '').split('?')[0];
  const [view, sec] = hashRaw.split('/');
  if (view === 'admin') return 'platform';
  if (view === 'admin-dashboard' && sec && VALID_ADMIN_SECTIONS.has(sec as AdminPortalSection)) {
    return sec as AdminPortalSection;
  }
  const p = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (p === 'admin') return 'platform';
  return 'crm-all';
};
const getDashboardTabFromHash = (): string => {
  if (typeof window === 'undefined') return 'courses';
  const hashRaw = window.location.hash.replace(/^#/, '').split('?')[0];
  const [view, tab] = hashRaw.split('/');
  if (view === 'my-learning') return 'learning';
  if (view === 'assignments') return 'learning';
  if (view === 'payments') return 'payments';
  if (view === 'dashboard' && tab && VALID_DASHBOARD_TABS.has(tab)) return tab;
  const p = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (p === 'my-learning' || p === 'assignments') return 'learning';
  if (p === 'payments') return 'payments';
  return 'courses';
};

export default function App() {
  const [currentView, setCurrentView] = useState<string>(getViewFromHash);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') {
      return 'light';
    }
    const saved = window.localStorage.getItem('mavionix-theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Share presets parameters when routing from other pages
  const [bookingPreset, setBookingPreset] = useState<{
    mainService: string;
    subService: string;
    preferredDate: string;
    budget: string;
    notes?: string;
  } | null>(null);
  const [industrySlug, setIndustrySlug] = useState<string | null>(null);
  const [dashboardTab, setDashboardTab] = useState<string>(getDashboardTabFromHash);
  const [adminSection, setAdminSection] = useState<AdminPortalSection>(getAdminSectionFromHash);
  const [serviceCategory, setServiceCategory] = useState<string | null>(null);
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  // Brief shimmer bar on route transitions for crisp visual feedback
  useEffect(() => {
    setIsRouteLoading(true);
    const timer = window.setTimeout(() => setIsRouteLoading(false), 380);
    return () => window.clearTimeout(timer);
  }, [currentView, industrySlug]);

  // Sync theme class to document document element
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    window.localStorage.setItem('mavionix-theme', theme);
  }, [theme]);

  useEffect(() => {
    const syncViewFromHash = () => {
      setCurrentView(getViewFromHash());
      setIndustrySlug(getIndustrySlugFromHash());
      setDashboardTab(getDashboardTabFromHash());
      setAdminSection(getAdminSectionFromHash());
    };

    window.addEventListener('hashchange', syncViewFromHash);
    window.addEventListener('popstate', syncViewFromHash);

    return () => {
      window.removeEventListener('hashchange', syncViewFromHash);
      window.removeEventListener('popstate', syncViewFromHash);
    };
  }, []);
  const handleViewChange = (view: string, slug?: string) => {
    const nextView = VALID_VIEWS.has(view) ? view : 'home';
    setCurrentView(nextView);
    setIndustrySlug(nextView === 'industries' ? (slug || null) : null);
    setServiceCategory(nextView === 'services' ? (slug || null) : null);
    if (nextView === 'dashboard') {
      const nextTab = slug && VALID_DASHBOARD_TABS.has(slug) ? slug : 'courses';
      setDashboardTab(nextTab);
      const nextHash = nextTab === 'courses' ? '#dashboard' : `#dashboard/${nextTab}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      return;
    }
    if (nextView === 'admin-dashboard') {
      const nextSec = slug && VALID_ADMIN_SECTIONS.has(slug as AdminPortalSection) ? (slug as AdminPortalSection) : 'crm-all';
      setAdminSection(nextSec);
      const nextHash = nextSec === 'crm-all' ? '#admin-dashboard' : `#admin-dashboard/${nextSec}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      return;
    }

    const nextHash = slug && nextView === 'industries' ? `#${nextView}/${slug}` : `#${nextView}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
  };


  // changes3565
  const handleBookingSubmit = (data: { mainService: string; subService: string; preferredDate: string; budget: string; notes?: string }) => {
    setBookingPreset(data);
    handleViewChange('contact');
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentView, industrySlug]);

  const handlePreSelectSubService = (subName: string, mainName: string, customBudget?: string, notes?: string) => {
    setBookingPreset({
      mainService: mainName,
      subService: subName,
      preferredDate: '',
      budget: customBudget || '',
      notes: notes || ''
    });
  };

  // View routing switcher
  const renderActiveSection = () => {
    switch (currentView) {
      case 'about':
        return <AboutSection onViewChange={handleViewChange} />;
      case 'services':
        return (
          <ServicesSection
            theme={theme}
            onViewChange={handleViewChange}
            onPreSelectSubService={handlePreSelectSubService}
            initialCategoryLabel={serviceCategory}
          />
        );
      case 'industries':
        return <IndustriesSection onViewChange={handleViewChange} activeSlug={industrySlug} />;
      case 'faq':
        return <FAQSection />;
      case 'whitepaper':
        return <WhitePaperSection onViewChange={handleViewChange} />;
      case 'blog':
        return <BlogSection onViewChange={handleViewChange} />;
      case 'portfolio':
        return <PortfolioSection onViewChange={handleViewChange} />;   //changes3565
      case 'careers':
        return <CareersSection theme={theme} />;
      case 'achievements':
        return <AchievementsSection onViewChange={handleViewChange} />;
      case 'contact':
        return (
          <ContactSection
            bookingPreset={bookingPreset}
            onClearPreset={() => setBookingPreset(null)}
          />
        );
      case 'get-started':
        return <GetStartedPage onViewChange={handleViewChange} />;
      case 'login':
        return (
          <AuthPage
            initialMode="login"
            theme={theme}
            onViewChange={handleViewChange}
            onModeSwitch={(nextMode) => handleViewChange(nextMode)}
          />
        );
      case 'signup':
        return (
          <AuthPage
            initialMode="signup"
            theme={theme}
            onViewChange={handleViewChange}
            onModeSwitch={(nextMode) => handleViewChange(nextMode)}
          />
        );
      case 'courses':
        return <CoursesCatalogPage onViewChange={handleViewChange} />;
      case 'verify-certificate':
        return <VerifyCertificatePage onViewChange={handleViewChange} />;
      case 'payments-success':
        return <PaymentStatusPage outcome="success" onViewChange={handleViewChange} />;
      case 'payments-failed':
        return <PaymentStatusPage outcome="failed" onViewChange={handleViewChange} />;
      case 'payments-pending':
        return <PaymentStatusPage outcome="pending" onViewChange={handleViewChange} />;
      case 'admin-login':
        return <AdminLoginPage theme={theme} onViewChange={handleViewChange} />;
      case 'admin-dashboard':
        return (
          <AdminDashboardPage
            theme={theme}
            activeSection={adminSection}
            onSectionChange={(sec) => handleViewChange('admin-dashboard', sec)}
            onThemeToggle={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
            onViewChange={handleViewChange}
          />
        );
      case 'dashboard':
        return (
          <DashboardPage
            theme={theme}
            activeTab={dashboardTab}
            onTabChange={(tab) => handleViewChange('dashboard', tab)}
            onThemeToggle={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
            onViewChange={handleViewChange}
          />
        );
      case 'cookie-policy':
        return <CookiePolicy onViewChange={handleViewChange} />;
      case 'terms-of-engagement':
        return <TermsOfEngagement onViewChange={handleViewChange} />;
        case 'terms-and-conditions':
        return <TermsAndConditions onViewChange={handleViewChange} />;
      case 'privacy-principles':
        return <PrivacyPrinciples onViewChange={handleViewChange} />;
      case 'professional-disclaimer':
        return <ProfessionalDisclaimer onViewChange={handleViewChange} />;
      case 'home':
      default:
        return (
          <HomeSection
            theme={theme}
            onViewChange={handleViewChange}
            onBookingSubmit={handleBookingSubmit}
          />
        );
    }
  };

  const isWorkspaceView =
    currentView === 'login' ||
    currentView === 'signup' ||
    currentView === 'dashboard' ||
    currentView === 'admin-login' ||
    currentView === 'admin-dashboard' ||
    currentView === 'payments-success' ||
    currentView === 'payments-failed' ||
    currentView === 'payments-pending';

  return (
    <AuthProvider>
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-[100dvh] flex flex-col justify-between relative ${
          isWorkspaceView
            ? 'mvx-workspace-bg text-slate-900 dark:text-slate-100'
            : 'bg-white text-gray-900 dark:bg-black dark:text-white transition-colors duration-300'
        }`}
        style={
          isWorkspaceView
            ? { backgroundColor: theme === 'dark' ? '#050a16' : '#f3f5fc' }
            : undefined
        }
      >
        {/* Global interactive 3D WebGL backdrop on public pages; simple animated techy mesh on login/signup/dashboard */}
        {isWorkspaceView ? (
          <WorkspaceBackground theme={theme} />
        ) : (
          <Suspense fallback={null}>
            <GlobalScene3D theme={theme} />
          </Suspense>
        )}
        <ScrollProgressBar />
        <AnimatePresence>
          {isRouteLoading && (
            <motion.div
              key="route-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-x-0 top-0 h-[3px] z-[80] pointer-events-none overflow-hidden"
              aria-hidden="true"
            >
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-1/2 bg-[#582090] dark:bg-[#c878f8]"
              />
            </motion.div>
          )}
        </AnimatePresence>
        {!isWorkspaceView && (
          <CommandPalette
            theme={theme}
            onThemeToggle={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
            onViewChange={handleViewChange}
          />
        )}

        {/* Scrollable grid top-anchor */}
        <span className="sr-only">Main Application Root Shell</span>

        {currentView !== 'login' &&
          currentView !== 'signup' &&
          currentView !== 'admin-login' &&
          currentView !== 'admin-dashboard' && (
          <Navbar
            currentView={currentView}
            dashboardTab={dashboardTab}
            onDashboardTabChange={(tab) => handleViewChange('dashboard', tab)}
            theme={theme}
            onThemeToggle={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
            onViewChange={handleViewChange}
          />
        )}

        {/* Main active layout */}
        <main id="main-content" className="relative z-10 flex-grow overflow-x-clip">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 14, scale: 0.994 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.996 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderActiveSection()}
            </motion.div>
          </AnimatePresence>
        </main>

        {!isWorkspaceView && <Footer onViewChange={handleViewChange} />}
        {!isWorkspaceView && (
          <Suspense fallback={null}>
            <AIAssistant />
          </Suspense>
        )}
      </div>
      <CookieConsent onViewChange={handleViewChange} />

    </MotionConfig>
    </AuthProvider>
  );
}
