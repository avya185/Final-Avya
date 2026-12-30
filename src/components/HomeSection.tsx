import React, { useState, useEffect, useRef } from 'react';
import { SERVICES, TESTIMONIALS } from '../data';
import { Globe, MessageSquare, Palette, Cpu, PenTool, Briefcase, ShieldCheck, Award, Zap, HeartHandshake, Smile, RefreshCw, Star, Users, ArrowRight, Clock, Sparkles, TrendingUp, BarChart3, Flame, CheckCircle2, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { enhanceImageUrl, enhancedSrcSet } from '../utils/images';
import { cardFadeUp, cardViewport, useCardTransition } from '../utils/animations';
import ROICalculator from './interactive/ROICalculator';
import BeforeAfterCompare from './interactive/BeforeAfterCompare';
import StarRating from './ui/StarRating';
import NewsSection from './NewsSection';
import QuickQueryCard from './QuickQueryCard';

interface HomeSectionProps {
  theme: 'light' | 'dark';
  onViewChange: (view: string, categoryOrSlug?: string) => void;
  onBookingSubmit: (bookingData: { mainService: string; subService: string; preferredDate: string; budget: string; notes?: string }) => void;
}
export default function HomeSection({ theme, onViewChange, onBookingSubmit }: HomeSectionProps) {
  const cardTransition = useCardTransition();

  // Interactive Widgets State
  const [activeBlueprintStep, setActiveBlueprintStep] = useState(0);
  const [testimonialFilter, setTestimonialFilter] = useState<'All' | 'AI Solutions' | 'Website Development'>('All');
  const [isTestimonialPaused, setIsTestimonialPaused] = useState(false);

  const filteredTestimonials = testimonialFilter === 'All'
    ? TESTIMONIALS
    : TESTIMONIALS.filter((t) =>
        testimonialFilter === 'AI Solutions'
          ? t.serviceTag === 'AI Solutions' || t.serviceTag === 'AI + Web'
          : t.serviceTag === 'Website Development' || t.serviceTag === 'AI + Web'
      );

  const averageTestimonialRating = (
    TESTIMONIALS.reduce((sum, t) => sum + t.ratingValue, 0) / TESTIMONIALS.length
  ).toFixed(1);

  // Testimonial scroller ref

  const testimonialScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll testimonials (pauses on hover/touch for comfortable reading)
  useEffect(() => {
    if (isTestimonialPaused) return;
    const interval = setInterval(() => {
      if (testimonialScrollRef.current) {
        const el = testimonialScrollRef.current;
        const totalScrollableWidth = el.scrollWidth - el.clientWidth;
        if (totalScrollableWidth <= 5) return;
        if (el.scrollLeft >= totalScrollableWidth - 5) {
          el.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          el.scrollBy({ left: 380, behavior: 'smooth' });
        }
      }
    }, 5200);
    return () => clearInterval(interval);
  }, [isTestimonialPaused, testimonialFilter]);

  const scrollTestimonialsBy = (dir: -1 | 1) => {
    const el = testimonialScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 380, behavior: 'smooth' });
  };

  // Map icon strings to Lucide components
  const renderCategoryIcon = (iconName: string) => {
    const props = { className: "text-[#582090] dark:text-[#d8b4fe] flex-shrink-0", size: 36 };
    switch (iconName) {
      case 'Globe': return <Globe {...props} />;
      case 'MessageSquare': return <MessageSquare {...props} />;
      case 'Palette': return <Palette {...props} />;
      case 'Cpu': return <Cpu {...props} />;
      case 'PenTool': return <PenTool {...props} />;
      case 'Toolbox': return <Briefcase {...props} />;
      default: return <Zap {...props} />;
    }
  };

  const industries = [
    { label: "E-commerce", icon: "🛒" },
    { label: "Healthcare", icon: "🩺" },
    { label: "EdTech", icon: "📚" },
    { label: "Real Estate", icon: "🏠" },
    { label: "B2B Services", icon: "👔" },
    { label: "Travel & Hospitality", icon: "✈️" },
    { label: "Finance & Retail", icon: "💳" },
    { label: "Energy & Utilities", icon: "⚡" },
  ];

  const doubledIndustries = [...industries, ...industries];

  return (
    <div className="w-full">
      {/* 1. FUTURISTIC HERO BANNER */}
      <section
        className="relative overflow-hidden border-b border-slate-100 bg-[#f7f5fb] px-4 pt-18 pb-6 sm:px-6 sm:pt-20 sm:pb-6 lg:px-8 lg:pt-20 lg:pb-7 dark:border-slate-900/50 dark:bg-[#100820]"
        aria-label="Welcome banner"
      >
        {/* Intricate premium multi-color gradient digital glow overlays */}
   {/* Intricate premium multi-color gradient digital glow overlays */}
<div className="absolute inset-0" />
<div className="absolute top-[10%] right-[-5%] h-[450px] w-[450px] rounded-full pointer-events-none z-0"></div>
<div className="absolute top-[40%] left-[-10%] h-[400px] w-[400px] rounded-full pointer-events-none z-0"></div>
      <div className="relative z-10 mx-auto max-w-7xl">
          <div className="reveal-down grid items-center gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-3xl text-center sm:text-left"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/70 bg-white/80 px-3 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.14em] sm:tracking-[0.22em] text-[#582090] shadow-sm backdrop-blur dark:border-[#582090]/25 dark:bg-white/5 dark:text-[#d8b4fe]">
                <Zap size={12} className="shrink-0" />
                Operational Digital Intelligence
              </div>
              <h1 className="mt-4 text-4xl font-black uppercase leading-[1.02] tracking-[-0.03em] text-slate-950 sm:text-5xl lg:text-[3.5rem] dark:text-white">
                Build with <span className="text-gradient-royal">Intelligence,</span> designed to{' '}
                <span className="text-gradient-lead">Lead.</span>
              </h1>

              <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base dark:text-slate-300 sm:mx-0">
                MaVionix India Private Limited specializes exclusively in <strong>AI Solutions</strong> and <strong>Website Development</strong>. We help startups and established businesses build fast, conversion-ready websites alongside intelligent chatbots, workflow automations, and live AI dashboards that cut manual tasks and turn concepts into self-running systems.
              </p>

              <div className="mt-5 flex flex-row flex-nowrap sm:flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
                <button onClick={() => onViewChange('services')} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-slate-950 px-3.5 py-2.5 sm:px-5 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider text-white transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-[#582090] dark:hover:bg-[#602098] dark:text-white cursor-pointer">
                  <span>Explore Services</span>
                  <ArrowRight size={14} className="shrink-0 sm:w-4 sm:h-4" />
                </button>
                <button onClick={() => onViewChange('contact')} className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-purple-200 bg-white px-3.5 py-2.5 sm:px-5 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider text-[#582090] shadow-sm transition hover:-translate-y-0.5 hover:border-[#582090] hover:shadow-lg dark:border-purple-400/35 dark:bg-slate-950/90 dark:text-[#d8b4fe] cursor-pointer">
                  <span className="sm:hidden">Strategy Call</span>
                  <span className="hidden sm:inline">Book a strategy call</span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-emerald-500" />
                  Govt. MSME Registered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={13} className="text-purple-600 dark:text-[#d8b4fe]" />
                  24h Scope Proposal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award size={13} className="text-[#582090]" />
                  30-Day Support Warranty
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="w-full max-w-xl justify-self-center lg:justify-self-end"
            >
              <QuickQueryCard />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. INFINITE SCROLLING INDUSTRIES TAPE */}
      <section className="relative py-4 bg-purple-950 overflow-hidden border-y border-purple-900 flex" aria-label="Industries we specialize in">


        {/* changes3565 no need of this */}
        {/* Soft left & right transparency masks for tape depth */}
        {/* <div className="absolute left-0 top-0 bottom-0 w-24 bg-[#582090] z-10 pointer-events-none"></div>
        <div className="absolute right-0 top-0 bottom-0 w-24 bg-[#582090] z-10 pointer-events-none"></div> */}

        <div className="flex items-center gap-8 whitespace-nowrap animate-infinite-scroll py-2 bg-transparent">
          {doubledIndustries.map((ind, idx) => (
            <div
              key={idx}
              className="inline-flex items-center gap-2 px-4 py-2 border border-purple-800 rounded-sm bg-purple-900 text-white text-xs sm:text-sm font-bold shadow-md hover:border-[#582090]/50 transition-colors cursor-default"
            >
              <span>{ind.icon}</span>
              <span>{ind.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 2.5. GRAPHITE CLIENT TRUST HUB */}
      <section className="py-7 sm:py-8 bg-white dark:bg-[#07070f] border-b border-slate-100 dark:border-slate-900/40 relative overflow-hidden" aria-label="Partner and Brand Trust row">
        <div className="absolute inset-0 opacity-[0.01] pointer-events-none [background-size:24px_24px]"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <p className="text-center text-[10px] sm:text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-loose mb-6">
            Supporting forward-thinking companies & local MSMEs scale operations
          </p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-6 md:grid md:grid-cols-5 md:items-center md:justify-items-center opacity-60 dark:opacity-40 hover:opacity-100 transition-opacity duration-300">
  <div className="flex items-center gap-1.5 focus:outline-none select-none basis-[28%] justify-center md:basis-auto">
    <span className="font-sans font-black text-slate-800 dark:text-slate-200 tracking-tighter text-sm uppercase">HIRING<span className="text-[#582090] font-extrabold">TECH</span></span>
  </div>
  <div className="flex items-center gap-1.5 focus:outline-none select-none basis-[28%] justify-center md:basis-auto">
    <span className="font-sans font-black text-slate-800 dark:text-slate-200 tracking-tighter text-sm uppercase">D2C<span className="text-[#582090] font-extrabold">APPAREL</span></span>
  </div>
  <div className="flex items-center gap-1.5 focus:outline-none select-none basis-[28%] justify-center md:basis-auto">
    <span className="font-sans font-black text-slate-800 dark:text-slate-200 tracking-tighter text-sm uppercase">ROHINI<span className="text-[#582090] font-extrabold">WELLNESS</span></span>
  </div>
  <div className="flex items-center gap-1.5 focus:outline-none select-none basis-[28%] justify-center md:basis-auto">
    <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tracking-tighter text-sm">GZ_SENSORS</span>
  </div>
  <div className="flex items-center gap-1.5 focus:outline-none select-none basis-[28%] justify-center md:basis-auto">
    <span className="font-sans font-black text-slate-800 dark:text-slate-200 tracking-tighter text-sm uppercase">DELHI<span className="text-emerald-500 font-extrabold">SaaS</span></span>
  </div>
</div>
        </div>
      </section>

      {/* 3. FLIP-CARD OVERVIEW SERVICE TIERS */}
      <section className="py-8 sm:py-9 bg-[#fbfbfe] dark:bg-[#08080c] relative" aria-labelledby="home-services-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-3xl mx-auto mb-6 space-y-3"
          >
            <h2 id="home-services-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">
              Choose the Capability Your Business Needs
            </h2>
            <div className="w-16 h-[4px] bg-[#582090] mx-auto"></div>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
              Pruning manual blocks is straightforward. Choose a focused service tier or map multiple scopes together.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {SERVICES.map((cat, idx) => (
              <motion.div
                key={cat.label}
                initial="hidden"
                whileInView="visible"
                viewport={cardViewport}
                variants={cardFadeUp}
                transition={cardTransition(idx)}
                className="mvx-tilt relative group min-h-[260px] p-6 bg-white dark:bg-[#0c0c14] border border-slate-200/50 dark:border-slate-900 rounded-sm shadow-sm transition-all duration-300 hover:shadow-md hover:border-blue-500/25 hover:-translate-y-1"
              >
                <div className="space-y-6">
                  {/* Category icon */}
                  <div className="w-12 h-12 rounded-sm bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center p-2 border border-blue-100/40 dark:border-blue-800/20 group-hover:scale-105 transition-transform">
                    {renderCategoryIcon(cat.icon)}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">{cat.label}</h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {cat.descShort} {cat.descLong}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-900">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Starting Package</span>
                    {/* changes3565 */}
                    <button
                      onClick={() => onViewChange('services', cat.label)}
                      className="text-xs font-bold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 transition-all duration-300 group-hover:[text-shadow:0_0_10px_rgba(37,99,235,0.7)] dark:group-hover:[text-shadow:0_0_10px_rgba(96,165,250,0.7)] group-hover:scale-[1.03]"
                    >
                      Learn More &rarr;
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3.2. PSYCHOLOGY CONVERSION LAYER: CONTRAST, ROI ESTIMATOR & SOLUTION FINDER */}
      <BeforeAfterCompare />
      <ROICalculator onApplyPlan={onBookingSubmit} />

      {/* 3.5. FEATURED CASE STUDIES & WORK METRICS GRID */}
      <section className="py-8 sm:py-9 bg-[#fafbff] dark:bg-[#07070d] border-t border-slate-100 dark:border-slate-900/40 relative overflow-hidden" aria-labelledby="cases-heading">
        <div className="absolute top-[30%] left-[-10%] w-[350px] h-[350px] rounded-full pointer-events-none z-0"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-3xl mx-auto mb-6 space-y-3"
          >
            <span className="text-xs font-black uppercase tracking-widest text-[#582090] dark:text-[#d8b4fe] block">Proven Performance</span>
            <h2 id="cases-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">
              Operational Case Studies
            </h2>
            <div className="w-16 h-[3px] bg-[#582090] mx-auto"></div>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
              Explore how custom architectures and targeted integrations have driven direct growth for our partners.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Case Study 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: 0, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white dark:bg-[#0c0c14] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors"
            >
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10.5px] text-rose-600 dark:text-rose-400 font-bold uppercase tracking-wider">
                    E-Commerce
                  </span>
                  <div className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold text-xs">
                    <TrendingUp size={12} />
                    <span>+140% Conversions</span>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                  Rohini Wellness Store (D2C)
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Redesigned checkout workflows, compressed site assets for sub-2s mobile loading, and set up automatic inventory synchronization pipelines.
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-1">
                  Shopify · Vite React · SEO
                </p>
              </div>
              <div className="px-6 py-3 bg-slate-50/70 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/5">
                <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold block">Average Speed Up: 68% Loading Reductions</span>
              </div>
            </motion.div>

            {/* Case Study 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white dark:bg-[#0c0c14] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors"
            >
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10.5px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                    AI Chatbot
                  </span>
                  <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                    <TrendingUp size={12} />
                    <span>40% Time Saved</span>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                  HiringTech Qualifying system
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Engineered an official Meta API customer bot with conversational menus for candidate pre-screening and qualification. Bypassed manual triage steps entirely.
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-1">
                  Meta WhatsApp · Node JS · Google Sheets API
                </p>
              </div>
              <div className="px-6 py-3 bg-slate-50/70 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/5">
                <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold block">Deflection Rate: 9,200 Queries Logged</span>
              </div>
            </motion.div>

            {/* Case Study 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: 0.16, ease: "easeOut" }}
              className="bg-white dark:bg-[#0c0c14] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-colors"
            >
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10.5px] text-[#582090] dark:text-indigo-400 font-bold uppercase tracking-wider">
                    Workflow Automation
                  </span>
                  <div className="flex items-center gap-1 text-[#582090] dark:text-indigo-400 font-bold text-xs">
                    <TrendingUp size={12} />
                    <span>20h / Wk Automated</span>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                  Delhi SaaS Pipeline Engine
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Integrated HubSpot CRM fields with n8n workflow systems. Programmed real-time leads scores routing, sales meetings sync, and slack notifications alerts.
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-1">
                  n8n Engine · HubSpot CRM · Zapier
                </p>
              </div>
              <div className="px-6 py-3 bg-slate-50/70 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/5">
                <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold block">Friction Deflected: Error Retries Active</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE MAVIONIX SECTION */}
      <section className="py-8 sm:py-9 bg-white dark:bg-[#07070f] border-t border-slate-100 dark:border-slate-800" aria-labelledby="why-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left side text layout */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <h2 id="why-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight uppercase">
                Why Partners Choose <span className="text-[#582090] dark:text-[#d8b4fe]">MaVionix India Private Limited</span>
              </h2>
              <div className="w-12 h-[3px] bg-[#582090]"></div>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                We replace empty digital promises with practical engineering, transparent timelines, and automated systems. Every single page or pipeline we construct serves a clear business goal: capturing data, deflecting helpdesk, or accelerating checkouts.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => onViewChange('contact')}
                  className="px-8 py-3.5 rounded-sm bg-slate-900 text-white dark:bg-[#6d28d9] dark:text-white font-extrabold text-xs tracking-wider uppercase shadow-sm cursor-pointer transition-all hover:opacity-90"
                >
                  Book Free Consult
                </button>
              </div>
            </motion.div>

            {/* Right side briefing illustration mockup */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-12 xl:col-span-5 lg:col-start-8"
            >
              <img
                src={enhanceImageUrl('https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=600&q=80', { width: 860, quality: 90 })}
                srcSet={enhancedSrcSet('https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=600&q=80', [520, 760, 960], { quality: 90 })}
                sizes="(min-width: 1280px) 42vw, 100vw"
                alt="MaVionix India Private Limited design team aligning custom app layouts and UI components"
                className="image-enhanced image-enhanced-photo w-full h-64 object-cover rounded-sm border border-slate-200 dark:border-slate-800 shadow"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </motion.div>

            {/* Unboxed Hairline Editorial Pillars (replaces 4 neon glow cards) */}
            <div className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 lg:gap-8 pt-6 border-t border-slate-200 dark:border-white/10">
              <div className="space-y-2">
                <ShieldCheck size={19} className="text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Government Compliant</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Registered under India's micro business registry (MSME Registered Co.) and active in Department of Startup India review logs.
                </p>
              </div>

              <div className="space-y-2">
                <Award size={19} className="text-[#582090] dark:text-indigo-400" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Certified Specialists</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Deeply specialized inside OpenAI fine-tuning paradigms, Google Gemini LLMs SDKs, and LangChain vector structures.
                </p>
              </div>

              <div className="space-y-2">
                <HeartHandshake size={19} className="text-rose-600 dark:text-rose-400" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">24/7 Operations</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Active monitoring checks and custom, monthly SLA agreements to resolve server issues before customers or staff are affected.
                </p>
              </div>

              <div className="space-y-2">
                <Users size={19} className="text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Expert Engineers</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Clear, prompt communication from veteran developers who map user experience cleanly before writing code libraries.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4.1. INTERACTIVE PARTNERSHIP BLUEPRINT (ROADMAP) */}
      <section className="py-8 sm:py-9 bg-[#fafbff] dark:bg-[#07070d] border-t border-slate-100 dark:border-slate-900/40 relative overflow-hidden" aria-labelledby="blueprint-heading">
        <div className="absolute top-[20%] right-[-15%] w-[400px] h-[400px] rounded-full pointer-events-none z-0"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-6 space-y-3">
            <span className="text-xs font-black uppercase tracking-widest text-[#582090] dark:text-[#d8b4fe] block">Our Process Blueprint</span>
            <h2 id="blueprint-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">
              How We Work Together
            </h2>
            <div className="w-16 h-[3px] bg-[#582090] mx-auto"></div>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
              A structured, client-centric timeline from the initial scope session to scaling your active pipelines.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Flat Hairline Step Selector List (keeps right panel as 1 purposeful card) */}
            <div className="lg:col-span-4 divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
              {[
                { step: "01", title: "Discovery Audit", label: "24h Scope Draft" },
                { step: "02", title: "Interactive UI/UX", label: "Figma wireframing" },
                { step: "03", title: "Agile Sandbox Sprints", label: "Coding & systems integrations" },
                { step: "04", title: "Automated QA Test", label: "Simulated load checks" },
                { step: "05", title: "Launch & Support", label: "Walkthroughs & retainers" }
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveBlueprintStep(idx)}
                  className={`w-full text-left py-3.5 px-3 border-l-2 flex items-center justify-between transition-colors group cursor-pointer ${activeBlueprintStep === idx
                    ? "border-[#582090] bg-purple-50/70 text-slate-950 dark:border-[#b85ee6]/55 dark:bg-purple-500/10 dark:text-white"
                    : "border-transparent text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.03]"
                    }`}
                  aria-label={`Show details for phase ${item.step}: ${item.title}`}
                >
                  <div className="flex items-center gap-4">
                    <span className={`text-xs font-bold font-mono tracking-wider ${activeBlueprintStep === idx ? "text-[#582090] dark:text-[#d8b4fe]" : "text-slate-400 dark:text-slate-500"
                      }`}>
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold tracking-tight">{item.title}</h3>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>
                    </div>
                  </div>
                  <ArrowRight size={14} className={`transition-transform duration-200 group-hover:translate-x-1 ${activeBlueprintStep === idx ? "text-[#582090] dark:text-[#d8b4fe]" : "text-slate-400"
                    }`} />
                </button>
              ))}
            </div>

            {/* Step Detail Content Card Column */}
            <div className="lg:col-span-8 bg-white dark:bg-[#0c0c14] border border-slate-200/50 dark:border-slate-900 rounded-sm p-8 shadow-sm min-h-[340px] flex flex-col justify-between relative overflow-hidden">
              {/* Abs grid pattern behind card */}
              <div className="absolute inset-0 opacity-[0.01] pointer-events-none [background-size:20px_20px]"></div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeBlueprintStep}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.22, ease: "easeInOut" }}
                  className="h-full flex flex-col justify-between relative z-10"
                >
                  {activeBlueprintStep === 0 && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                        <Clock size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Phase 01 &bull; 24h Initiation</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase leading-snug">
                        Discovery Audit &amp; Technical Scope Mapping
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                        We start with a thorough analysis of your team's existing manual procedures. We research what applications you use (e.g., spreadsheets, legacy CRM databases, or manual messaging queues), identify friction points, and present a structured digital blueprint with a fixed, transparent proposal.
                      </p>
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-900">
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Core Deliverables</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">Data flow charts &amp; quote proposal</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-455 dark:text-slate-500 uppercase tracking-widest block">Average Duration</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">1 - 2 Business Days</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeBlueprintStep === 1 && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 text-[#582090] dark:text-indigo-400">
                        <Palette size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Phase 02 &bull; Visual Architecture</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase leading-snug">
                        Interactive Figma UI/UX Design Models
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                        Before writing any frontend code, our design unit constructs pixel-perfect layout blueprints inside collaborative Figma workspace frames. This includes actual mock screen states, wireframe links, key user paths, and detailed spacing component charts.
                      </p>
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-900">
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Core Deliverables</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">Clickable high-fidelity Figma links</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-455 dark:text-slate-500 uppercase tracking-widest block">Average Duration</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">3 - 7 Business Days</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeBlueprintStep === 2 && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                        <Cpu size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Phase 03 &bull; Core Development</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase leading-snug">
                        Agile Sprints inside Private Dev Sandboxes
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                        Our developers write production-grade, modular code libraries on Vite React architectures. We connect CRM hooks, deploy Pinecone vector nodes, implement robust server routes, and connect your systems to automated, self-running operations pipelines.
                      </p>
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-900">
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Core Deliverables</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">Weekly testable codebase previews</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-455 dark:text-slate-500 uppercase tracking-widest block">Average Duration</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">2 - 5 Business Weeks</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeBlueprintStep === 3 && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 text-amber-500">
                        <ShieldCheck size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Phase 04 &bull; Stress Testing</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase leading-snug">
                        Automated Quality Gates &amp; Edge Case Testing
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                        We initiate multiple functional checks. We scan of potential script errors under our typescript configurations, simulate chatbot boundaries to ensure safe responses, analyze Core Web Vitals targets, and run responsive resolution stress checks.
                      </p>
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-900">
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Core Deliverables</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">Performance, SEO &amp; responsive logs</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-455 dark:text-slate-500 uppercase tracking-widest block">Average Duration</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">2 - 5 Business Days</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeBlueprintStep === 4 && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
                        <Sparkles size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Phase 05 &bull; Operational Launch</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase leading-snug">
                        Handoff Video Manuals &amp; Retainer SLA Provisioning
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                        To keep handoff seamless, we record custom walkthrough recordings teaching your team how to scale copy or databases. Standard retainers enable security sweeps, automated cloud databases backups, and immediate troubleshooting support.
                      </p>
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-900">
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Core Deliverables</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">Credentials key, tutorial loops &amp; Retainer SLA</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-extrabold text-[#94a3b8] dark:text-slate-500 uppercase tracking-widest block">Average Duration</span>
                          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold mt-1">Ongoing Operations Support</p>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-900/50 flex justify-end">
                <button
                  onClick={() => onViewChange('contact')}
                  className="px-6 py-2.5 bg-slate-900 text-white dark:bg-[#6d28d9] dark:text-white font-black text-xs uppercase tracking-wider rounded-sm hover:opacity-90 active:scale-[0.99] transition-transform shadow-sm cursor-pointer"
                >
                  Consult on your Scope &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS SECTION WITH ENHANCED CAROUSEL */}
      <section className="py-8 sm:py-9 bg-[#fbfbfe] dark:bg-[#08080c] relative" aria-labelledby="testimonial-header-text">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-7 space-y-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-white/85 px-3.5 py-1 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#582090] shadow-sm dark:border-[#582090]/30 dark:bg-purple-950/30 dark:text-[#d8b4fe]">
              <Sparkles size={12} />
              Client Testimonials
            </span>
            <h2 id="testimonial-header-text" className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white uppercase">
              What Our <span className="text-gradient-royal">Partners Say</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Verified outcomes from founders and teams shipping AI Solutions and Website Development with MaVionix India Private Limited.
            </p>

            {/* Trust summary pill */}
            <div className="pt-1 flex justify-center">
              <div className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-full border border-purple-200/70 bg-white/90 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm dark:border-[#582090]/25 dark:bg-[#0e1020] dark:text-slate-200">
                <span className="inline-flex items-center gap-1">
                  <Star size={14} className="fill-amber-400 text-amber-400" />
                  <strong className="text-slate-900 dark:text-white tabular-nums">{averageTestimonialRating} / 5.0</strong>
                </span>
                <span className="h-3 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
                <span>{TESTIMONIALS.length} Verified Reviews</span>
                <span className="hidden h-3 w-px bg-slate-200 dark:bg-slate-700 sm:inline-block" aria-hidden="true" />
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={13} />
                  98% Retention
                </span>
              </div>
            </div>
          </div>

          {/* Filter pills + Carousel navigation arrows */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter client reviews">
              {(['All', 'AI Solutions', 'Website Development'] as const).map((label) => {
                const active = testimonialFilter === label;
                return (
                  <button
                    key={label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTestimonialFilter(label);
                      testimonialScrollRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider transition cursor-pointer ${
                      active
                        ? 'bg-slate-950 text-white shadow-md dark:bg-[#6d28d9]'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-[#582090] hover:text-[#582090] dark:border-slate-800 dark:bg-[#0e1020] dark:text-slate-300 dark:hover:border-[#582090]/50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1 tabular-nums">
                {filteredTestimonials.length} reviews
              </span>
              <button
                type="button"
                onClick={() => scrollTestimonialsBy(-1)}
                aria-label="Previous testimonials"
                className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 flex items-center justify-center hover:border-[#582090] hover:text-[#582090] transition shadow-sm cursor-pointer dark:border-slate-800 dark:bg-[#0e1020] dark:text-slate-200 dark:hover:border-[#c878f8]"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                onClick={() => scrollTestimonialsBy(1)}
                aria-label="Next testimonials"
                className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 flex items-center justify-center hover:border-[#582090] hover:text-[#582090] transition shadow-sm cursor-pointer dark:border-slate-800 dark:bg-[#0e1020] dark:text-slate-200 dark:hover:border-[#c878f8]"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          <div
            ref={testimonialScrollRef}
            onMouseEnter={() => setIsTestimonialPaused(true)}
            onMouseLeave={() => setIsTestimonialPaused(false)}
            onTouchStart={() => setIsTestimonialPaused(true)}
            onTouchEnd={() => setIsTestimonialPaused(false)}
            className="flex gap-5 overflow-x-auto pb-6 snap-x snap-mandatory scrollbar-none scroll-smooth"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {filteredTestimonials.map((test, index) => (
              <motion.div
                key={`${testimonialFilter}-${test.name}`}
                initial="hidden"
                whileInView="visible"
                viewport={cardViewport}
                variants={cardFadeUp}
                transition={cardTransition(index, 0.45, 0.04)}
                className="relative flex-shrink-0 overflow-hidden w-[min(320px,86vw)] sm:w-[370px] bg-white dark:bg-[#0c0c14] border border-slate-200/70 dark:border-slate-800/80 p-5 sm:p-6 rounded-2xl shadow-sm snap-start flex flex-col justify-between"
              >
                <div className="absolute inset-x-0 top-0 h-[3px] bg-[#582090]" aria-hidden="true" />
                <Quote size={26} className="absolute top-4 right-4 text-purple-500/15 dark:text-[#d8b4fe]/15" aria-hidden="true" />

                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2 pr-8">
                    {test.serviceTag && (
                      <span className="inline-flex items-center rounded-full border border-purple-200/80 bg-purple-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#582090] dark:border-[#582090]/30 dark:bg-purple-950/40 dark:text-[#d8b4fe]">
                        {test.serviceTag}
                      </span>
                    )}
                    {test.impactMetric && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <TrendingUp size={11} />
                        {test.impactMetric}
                      </span>
                    )}
                  </div>

                  {/* Rating Stars row */}
                  <div className="flex items-center gap-2">
                    <StarRating value={test.ratingValue} size={14} showValue />
                    <span className="h-3 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
                    <span className="text-[11px] font-bold text-slate-400">{test.reviewDate}</span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    &ldquo;{test.content}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-3.5 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  <img
                    src={enhanceImageUrl(test.avatar, { width: 128, height: 128, quality: 90, crop: 'faces' })}
                    alt={`${test.name}, ${test.role} at ${test.company}`}
                    className="w-12 h-12 rounded-full object-cover object-top ring-2 ring-purple-300/60 dark:ring-purple-500/40 shrink-0"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight truncate">{test.name}</h3>
                      <CheckCircle2 size={13} className="shrink-0 text-emerald-500" aria-label="Verified client" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {test.role}, <span className="text-[#582090] dark:text-[#d8b4fe] font-bold">{test.company}</span>
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="text-center text-[11px] font-semibold text-slate-400 mt-1">
            Hover to pause &middot; Swipe or use arrows to browse all {filteredTestimonials.length} reviews
          </div>
        </div>
      </section>

      {/* 6. IN THE NEWS / PRESS SPOTLIGHT */}
      <NewsSection compact onViewChange={onViewChange} />

    </div>
  );
}
