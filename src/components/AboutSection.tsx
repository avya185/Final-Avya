import React, { useEffect, useState } from 'react';
import { FUTURE_GOALS, CERTIFICATIONS } from '../data';
import {
  Award,
  ShieldAlert,
  BadgeCheck,
  CheckCircle,
  Milestone,
  MapPin,
  Mail,
  Phone,
  ArrowUpRight,
  Cpu,
  Palette,
  Users,
  Building2,
  Globe,
  Sparkles,
  FlaskConical,
  GraduationCap,
  Trophy,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { enhanceImageUrl, enhancedSrcSet } from '../utils/images';
import PageHero from './ui/PageHero';
import NewsSection from './NewsSection';
import { cardViewport, useCardTransition } from '../utils/animations';

interface AboutSectionProps {
  onViewChange: (view: string) => void;
}

const ABOUT_SLIDES = [
  {
    src: 'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1200&q=80',
    alt: 'Real engineering team collaborating on software builds',
  },
  {
    src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
    alt: 'Engineering team collaborating over laptops during a software build review',
  },
  {
    src: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&q=80',
    alt: 'Software specialist leading technical product strategy',
  },
  {
    src: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=1200&q=80',
    alt: 'AI systems architect overseeing cloud and automation deployments',
  },
  {
    src: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    alt: 'Executive team planning automation and operational workflows',
  },
  {
    src: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
    alt: 'Engineering team reviewing live web interfaces together',
  },
  {
    src: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80',
    alt: 'Web UI/UX design and interactive prototyping with team collaboration',
  },
  {
    src: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
    alt: 'Product workshop planning scalable AI software solutions',
  },
  {
    src: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=1200&q=80',
    alt: 'Engineering and operations specialists collaborating at MaVionix',
  },
  {
    src: 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=1200&q=80',
    alt: 'Developer working on modern web engineering and AI workflows',
  },
];

const DELHI_LOCATION_SLIDES = [
  {
    src: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=900&q=80',
    alt: 'MaVionix NCR engineering specialists reviewing client strategy',
  },
  {
    src: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=900&q=80',
    alt: 'Product architect mapping AI workflow milestones in Delhi NCR',
  },
  {
    src: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=900&q=80',
    alt: 'Operations specialist coordinating remote delivery from Delhi NCR',
  },
  {
    src: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=80',
    alt: 'Technical consultant partnering with startups across Delhi NCR',
  },
];

const TIMELINE_META: Record<
  string,
  { status: string; accent: string; tags: string[]; Icon: typeof Globe; isCurrent?: boolean }
> = {
  '2026': {
    status: 'Active Phase',
    accent: '#582090',
    tags: ['AI Solutions', 'Website Development', 'Remote Delivery'],
    Icon: Globe,
    isCurrent: true,
  },
  '2027': {
    status: 'In Design',
    accent: '#582090',
    tags: ['Proprietary SaaS', 'Auto-Qualification'],
    Icon: Sparkles,
  },
  '2028': {
    status: 'Planned R&D',
    accent: '#582090',
    tags: ['Micro-LLMs', 'On-Premise Pipelines', 'Delhi NCR Hub'],
    Icon: FlaskConical,
  },
  '2029': {
    status: 'Expansion',
    accent: '#582090',
    tags: ['EdTech Training', 'Healthcare Routing'],
    Icon: GraduationCap,
  },
  '2030': {
    status: 'North Star',
    accent: '#059669',
    tags: ['Clean Code', 'Prompt Delivery', 'Measurable Outcomes'],
    Icon: Trophy,
  },
};

export default function AboutSection({ onViewChange }: AboutSectionProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeLocationSlide, setActiveLocationSlide] = useState(0);
  const [activeGoalIndex, setActiveGoalIndex] = useState(0);
  const cardTransition = useCardTransition();

  useEffect(() => {
    const slideTimer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % ABOUT_SLIDES.length);
    }, 3500);

    return () => window.clearInterval(slideTimer);
  }, []);

  useEffect(() => {
    const locationTimer = window.setInterval(() => {
      setActiveLocationSlide((current) => (current + 1) % DELHI_LOCATION_SLIDES.length);
    }, 4200);

    return () => window.clearInterval(locationTimer);
  }, []);

  const renderBadgeIcon = (type: string) => {
    switch (type) {
      case 'medal': return <Award className="text-[#582090] dark:text-[#d8b4fe]" size={18} />;
      case 'shield': return <ShieldAlert className="text-amber-500" size={18} />;
      case 'check': return <BadgeCheck className="text-emerald-500" size={18} />;
      default: return <CheckCircle className="text-violet-600 dark:text-violet-300" size={18} />;
    }
  };

  return (
    <div className="w-full relative pt-20 pb-10 overflow-hidden bg-white dark:bg-[#07070f]">
      {/* Subtle dotted grid decoration */}
      <div className="absolute inset-0 opacity-[0.015] pointer-events-none [background-size:16px_16px]"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* 1. SECTION INTRO */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center mb-8"
        >
          {/* changes3565 */}
          <div className="lg:col-span-5 relative min-h-[340px] sm:min-h-[420px] flex items-end justify-center pt-8 sm:pt-10" aria-hidden="true">
            <div className="about-robo-stage">
              <span className="about-robo-core"></span>
              <span className="about-robo-ring about-robo-ring-one"></span>
              <span className="about-robo-ring about-robo-ring-two"></span>
              <span className="about-robo-grid"></span>
              <span className="about-robo-beam"></span>
              <img
                src="/mavionix-robo.png"
                alt="MaVionix India Private Limited branded robot assistant illustration"
                className="about-robo-image"
                loading="eager"
                decoding="async"
              />
            </div>
          </div>

          <div className="lg:col-span-7 text-center lg:text-left space-y-4 pt-6">
          
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/70 bg-white/80 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.24em] text-[#582090] shadow-sm backdrop-blur dark:border-[#582090]/25 dark:bg-white/5 dark:text-[#d8b4fe] mx-auto lg:mx-0">
  <Building2 size={12} />
  About MaVionix India Private Limited
</div> <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-tight">
              Connecting Traditional Workflows with <span className="text-gradient-royal">Smart</span>{' '}
              <span className="text-slate-900 dark:text-white">Systems</span> and{' '}
              <span className="text-gradient-lead">Intelligence</span>
            </h1>
            <div className="w-16 h-[3px] bg-[#582090] mx-auto lg:mx-0"></div>
            <p className="text-xs sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed font-medium max-w-2xl mx-auto lg:mx-0">
              Headquartered in A-1/86, Sector-17, Rohini, Delhi - 110085, with an office in Modinagar, Ghaziabad - 201204, MaVionix India Private Limited bridges the gap between manual business routines and modern, automated tech stacks.
            </p>
          </div>
        </motion.div>

        {/* 2. THE STORY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center mb-8">
          {/* Detailed textual info */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-5"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight uppercase">
              Our Journey &amp; Operational Ideals
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              MaVionix India Private Limited originated from a key observation: while advanced AI models (such as Gemini or OpenAI) are incredibly powerful, most traditional businesses struggle to implement them into practical, everyday workflows. We resolved to make these technologies highly accessible.
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              We shifted away from generic digital templates. By developing robust web pages, integrating official communication APIs, and deploying precise code bases, we construct digital solutions that solve real business bottlenecks. Our focus is on clean architectures, measurable lead conversions, and rapid support.
            </p>

            {/* Premium Journey Slider */}
            <div className="pt-2">
              <div className="relative h-48 sm:h-56 overflow-hidden rounded-sm border border-slate-200 dark:border-slate-800 shadow-sm bg-slate-950">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={ABOUT_SLIDES[activeSlide].src}
                    src={enhanceImageUrl(ABOUT_SLIDES[activeSlide].src, { width: 1200, quality: 90 })}
                    srcSet={enhancedSrcSet(ABOUT_SLIDES[activeSlide].src, [640, 960, 1200, 1440], { quality: 90 })}
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    alt={ABOUT_SLIDES[activeSlide].alt}
                    className="image-enhanced image-enhanced-photo absolute inset-0 h-full w-full object-cover"
                    loading={activeSlide === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    referrerPolicy="no-referrer"
                  />
                </AnimatePresence>
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 bg-[#100820]/60 px-4 pb-3 pt-10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white">
                    {String(activeSlide + 1).padStart(2, '0')} / {ABOUT_SLIDES.length}
                  </span>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {ABOUT_SLIDES.map((slide, index) => (
                      <span
                        key={slide.src}
                        className={`h-1.5 rounded-full transition-all duration-300 ${index === activeSlide ? 'w-5 bg-white' : 'w-1.5 bg-white/45'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 flex gap-4 items-center">
              <button
                onClick={() => onViewChange('services')}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] uppercase tracking-wider hover:underline"
              >
                Browse our Catalog &rarr;
              </button>
              <span className="text-slate-300 dark:text-slate-800 hidden sm:inline">|</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-medium italic block">
                Official MSME Registered Enterprise.
              </span>
            </div>
          </motion.div>

          {/* Clean Corporate Registrations Card (hairline rows inside, no nested boxes) */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 bg-white dark:bg-[#0c0c14] border border-slate-200 dark:border-white/10 p-6 sm:p-7 rounded-xl shadow-xs"
          >
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
              Corporate Registrations
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {CERTIFICATIONS.map((cert) => (
                <div
                  key={cert.name}
                  className="flex gap-3.5 items-start py-3.5 first:pt-1 last:pb-1"
                >
                  <span className="mt-0.5 shrink-0">
                    {renderBadgeIcon(cert.badgeType)}
                  </span>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                      {cert.name}
                    </h4>
                    <span className="text-[11px] text-[#582090] dark:text-[#d8b4fe] font-semibold block mt-0.5">{cert.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* 2.5 FOUNDER'S INFO — MAANYA TYAGI */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mvx-no-tilt relative overflow-hidden rounded-2xl border border-purple-200/75 dark:border-[#582090]/25 bg-[#fbfbfe] dark:bg-[#090b16] p-5 sm:p-7 mb-7 shadow-lg"
          aria-labelledby="founder-heading"
        >
          {/* Top gradient accent hairline */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
            style={{ background: '#582090' }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -left-20 -bottom-20 h-56 w-56 rounded-full opacity-15 dark:opacity-20"
            style={{ background: 'none' }}
            aria-hidden="true"
          />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Founder Portrait */}
            <div className="md:col-span-4 flex justify-center md:justify-start">
              <div className="relative w-full max-w-[270px] overflow-hidden rounded-xl border border-purple-200/80 dark:border-purple-400/35 bg-slate-900 shadow-[0_18px_40px_-16px_rgba(46,16,101,0.42)]">
                <img
                  src="/maanya-tyagi.jpg"
                  alt="Maanya Tyagi, Founder of MaVionix India Private Limited"
                  className="w-full aspect-[4/5] object-cover object-top"
                  loading="lazy"
                  decoding="async"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 text-left"
                  style={{ background: '#582090' }}
                >
                  <p className="text-sm font-black tracking-tight" style={{ color: '#ffffff' }}>
                    Maanya Tyagi
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: '#d8b4fe' }}>
                    Founder &amp; Vision Lead
                  </p>
                </div>
              </div>
            </div>

            {/* Founder Bio & Focus */}
            <div className="md:col-span-8 space-y-4 text-left">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-purple-50/90 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#582090] dark:border-purple-400/30 dark:bg-purple-500/15 dark:text-[#d8b4fe]">
                  <Sparkles size={12} />
                  Founder&apos;s Info · Leadership
                </span>
                <h2
                  id="founder-heading"
                  className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950 dark:text-white uppercase"
                >
                  Maanya <span className="text-gradient-royal">Tyagi</span>
                </h2>
                <p className="text-xs sm:text-sm font-bold text-[#582090] dark:text-[#d8b4fe] uppercase tracking-wider">
                  Founder, MaVionix India Private Limited
                </p>
              </div>

              <div className="w-14 h-[3px] rounded-full" style={{ background: '#582090' }} />

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                Maanya Tyagi is the Founder of MaVionix India Private Limited, a technology-driven company focused on building innovative solutions in artificial intelligence, software development and emerging technologies. She leads the company&apos;s vision, research initiatives and innovation strategy, focusing on transforming ideas into practical solutions that address real-world challenges. Her work spans research, product development and technology innovation, with interests in AI, healthcare technology, robotics and intelligent systems. She is passionate about building impactful technologies through creativity, research and collaboration.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {['Artificial Intelligence', 'Healthcare Technology', 'Robotics & Intelligent Systems', 'Research & Product Innovation'].map((area) => (
                  <span
                    key={area}
                    className="inline-flex items-center rounded-full border border-purple-200/70 bg-purple-50/70 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-[#582090] dark:border-purple-400/25 dark:bg-purple-500/10 dark:text-[#d8b4fe]"
                  >
                    {area}
                  </span>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onViewChange('contact')}
                  style={{ background: '#582090', color: '#ffffff' }}
                  className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[11px] font-black uppercase tracking-wider shadow-md hover:-translate-y-0.5 transition cursor-pointer"
                >
                  Connect With MaVionix India Private Limited
                  <ArrowUpRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </motion.section>

        {/* SPECIAL EXPERTS SECTION (no outer box wrapper around team cards) */}
        <section className="py-10 mb-7 border-t border-slate-200/80 dark:border-white/10 relative" aria-labelledby="specialists-heading">
          <div className="text-center max-w-3xl mx-auto mb-8 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-widest text-[#582090] dark:text-[#d8b4fe] block">Our Specialists</span>
            <h2 id="specialists-heading" className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase leading-snug tracking-tight">
              Certified Engineering Team
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              Our core experts combine technical rigor with user experience flow optimization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Team Mate 1: Prateek Sharma */}
            <div
              className="reveal-up bg-white dark:bg-[#0c0c14] border border-slate-200/60 p-6 rounded-sm text-center space-y-4 shadow-sm hover:border-indigo-500/30 dark:hover:border-indigo-400/20 hover:glow-indigo-shimmer hover:-translate-y-1 transition-all duration-300 group accent-line-indigo"
            >
              <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-indigo-50/50 dark:bg-slate-950 flex items-center justify-center border border-[#ebdff7] relative select-none">
                <span className="text-lg sm:text-xl font-black text-[#582090] uppercase font-mono group-hover:scale-105 transition-transform duration-200">PS</span>
                <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#582090] border-2 border-white dark:border-[#0c0c14] flex items-center justify-center shadow-xs" title="Lead Solutions Architect">
                  <Cpu size={11} className="text-white" />
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide">Prateek Sharma</h3>
                <p className="text-xs text-[#582090] font-extrabold uppercase tracking-wider">Lead Solutions Architect</p>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                Over 8 years of database design, secure Express configurations, and cloud deployment. Alumnus of NCR engineering academies.
              </p>
            </div>

            {/* Team Mate 2: Neha Chawla */}
            <div
              className="reveal-up bg-white dark:bg-[#0c0c14] border border-slate-200/60 p-6 rounded-sm text-center space-y-4 shadow-sm hover:border-rose-500/30 dark:hover:border-rose-400/20 hover:glow-rose-shimmer hover:-translate-y-1 transition-all duration-300 group accent-line-rose"
            >
              <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-rose-50/50 dark:bg-slate-950 flex items-center justify-center border border-[#ebdff7] relative select-none">
                <span className="text-lg sm:text-xl font-black text-rose-500 uppercase font-mono group-hover:scale-105 transition-transform duration-200">NC</span>
                <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-rose-500 border-2 border-white dark:border-[#0c0c14] flex items-center justify-center shadow-xs" title="Principal UI/UX Designer">
                  <Palette size={11} className="text-white" />
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide">Neha Chawla</h3>
                <p className="text-xs text-rose-500 font-extrabold uppercase tracking-wider">Principal UI/UX Designer</p>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                Focuses strictly on website UI/UX conversion maps, responsive screen layouts (Figma), and seamless interactive wireframe structures.
              </p>
            </div>

            {/* Team Mate 3: Anu Sharma */}
            <div
              className="reveal-up bg-white dark:bg-[#0c0c14] border border-slate-200/60 p-6 rounded-sm text-center space-y-4 shadow-sm hover:border-emerald-500/30 dark:hover:border-emerald-400/20 hover:glow-emerald-shimmer hover:-translate-y-1 transition-all duration-300 group accent-line-emerald"
            >
              <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-emerald-50/50 dark:bg-slate-950 flex items-center justify-center border border-[#ebdff7] relative select-none">
                <span className="text-lg sm:text-xl font-black text-emerald-600 uppercase font-mono group-hover:scale-105 transition-transform duration-200">AS</span>
                <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0c0c14] flex items-center justify-center shadow-xs" title="Automation Specialist">
                  <Cpu size={11} className="text-white" />
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide">Anu Sharma</h3>
                <p className="text-xs text-emerald-600 font-extrabold uppercase tracking-wider">Automation Specialist</p>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                Deploys official Meta Business API sandboxes, n8n workflow automation pipelines, OpenAI vector embeddings, and LangChain chatbot systems.
              </p>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE 2026–2030 ROADMAP TIMELINE (open on page, no outer box card) */}
        <section
          className="relative py-10 mb-7 border-t border-slate-200/80 dark:border-white/10"
          aria-labelledby="roadmap-heading"
        >

          {/* Header */}
          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-2.5 mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-purple-50/90 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#582090] dark:border-purple-400/30 dark:bg-purple-500/15 dark:text-[#d8b4fe]">
              <Milestone size={12} />
              Strategic Roadmap · 2026–2030
            </span>
            <h2
              id="roadmap-heading"
              className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight uppercase"
            >
              Forward Corporate <span className="text-gradient-royal">Timeline</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
              Charting our strategic steps to scale operations and deploy helpful AI automation pipelines.
            </p>
          </div>

          {/* Interactive Year Progress Rail */}
          <div className="relative z-10 max-w-3xl mx-auto mb-7 px-1" role="tablist" aria-label="Select roadmap year">
            <div className="relative flex items-center justify-between gap-1.5">
              {/* Background track */}
              <div
                className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 h-[2px] bg-slate-200 dark:bg-slate-800 rounded-full"
                aria-hidden="true"
              />
              {/* Animated filled track */}
              <div
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-[2px] rounded-full transition-all duration-300"
                style={{
                  width: `calc(${(activeGoalIndex / Math.max(1, FUTURE_GOALS.length - 1)) * 100}% - ${
                    (activeGoalIndex / Math.max(1, FUTURE_GOALS.length - 1)) * 2
                  }rem)`,
                  background: '#582090',
                }}
                aria-hidden="true"
              />

              {FUTURE_GOALS.map((goal, idx) => {
                const isActive = idx === activeGoalIndex;
                const isPast = idx < activeGoalIndex;
                const meta = TIMELINE_META[goal.year];
                return (
                  <button
                    key={goal.year}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveGoalIndex(idx)}
                    style={
                      isActive
                        ? { background: meta?.accent || '#7c3aed', color: '#ffffff' }
                        : undefined
                    }
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-black tabular-nums transition-all duration-200 cursor-pointer border ${
                      isActive
                        ? 'border-transparent shadow-md scale-105'
                        : isPast
                        ? 'border-purple-300/80 bg-purple-50 text-[#582090] dark:border-purple-400/40 dark:bg-purple-950/60 dark:text-[#d8b4fe]'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-[#582090] hover:text-[#582090] dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-[#c878f8]'
                    }`}
                  >
                    {meta?.isCurrent && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-300 animate-pulse' : 'bg-emerald-500'}`}
                        aria-hidden="true"
                      />
                    )}
                    {goal.year}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Alternating Center-Spine Timeline (md+) / Left-Rail Timeline (mobile) */}
          <div className="relative z-10 max-w-5xl mx-auto">
            {/* Center / Left vertical spine */}
            <div
              className="pointer-events-none absolute top-2 bottom-2 left-4 md:left-1/2 md:-translate-x-1/2 w-[2px] rounded-full opacity-35 dark:opacity-50"
              style={{ background: '#059669' }}
              aria-hidden="true"
            />

            <div className="space-y-4 md:space-y-5">
              {FUTURE_GOALS.map((goal, idx) => {
                const isLeft = idx % 2 === 0;
                const isActive = idx === activeGoalIndex;
                const meta = TIMELINE_META[goal.year] ?? {
                  status: 'Milestone',
                  accent: '#582090',
                  tags: [],
                  Icon: Milestone,
                };
                const Icon = meta.Icon;

                return (
                  <motion.div
                    key={goal.year}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={cardViewport}
                    transition={cardTransition(idx, 0.45, 0.05)}
                    className={`relative grid grid-cols-1 md:grid-cols-2 md:gap-8 items-center pl-11 md:pl-0`}
                  >
                    {/* Glowing Spine Node */}
                    <button
                      type="button"
                      onClick={() => setActiveGoalIndex(idx)}
                      aria-label={`Focus ${goal.year}: ${goal.title}`}
                      style={
                        isActive
                          ? { background: meta.accent, color: '#ffffff', boxShadow: '0 0 22px rgba(124,58,237,0.45)' }
                          : undefined
                      }
                      className={`absolute left-4 md:left-1/2 -translate-x-1/2 top-4 md:top-1/2 md:-translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'border-white dark:border-slate-950 scale-110'
                          : 'border-purple-400/70 bg-white text-[#582090] hover:scale-105 dark:border-purple-400/40 dark:bg-slate-950 dark:text-[#d8b4fe]'
                      }`}
                    >
                      <Icon size={14} />
                    </button>

                    {/* Milestone Card placed left or right on md+ */}
                    <div
                      onClick={() => setActiveGoalIndex(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveGoalIndex(idx);
                        }
                      }}
                      className={`relative overflow-hidden rounded-xl border bg-white dark:bg-[#0e1222] p-4 sm:p-5 text-left transition-all duration-250 cursor-pointer ${
                        isLeft ? 'md:col-start-1' : 'md:col-start-2'
                      } ${
                        isActive
                          ? 'border-[#582090]/70 dark:border-[#b85ee6]/55 shadow-[0_14px_34px_-14px_rgba(124,58,237,0.35)] dark:shadow-[0_16px_40px_-14px_rgba(34,211,238,0.28)]'
                          : 'border-slate-200/80 dark:border-white/10 shadow-sm hover:border-purple-300 dark:hover:border-[#582090]/40'
                      }`}
                    >
                      {/* Phase gradient top bar */}
                      <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
                        style={{ background: meta.accent, opacity: isActive ? 1 : 0.45 }}
                        aria-hidden="true"
                      />

                      {/* Subtle faded year watermark */}
                      <span
                        className="pointer-events-none select-none absolute right-3.5 top-2.5 text-3xl sm:text-4xl font-black tabular-nums tracking-tighter text-slate-900/[0.045] dark:text-white/[0.055]"
                        aria-hidden="true"
                      >
                        {goal.year}
                      </span>

                      <div className="relative z-10 pr-12">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white"
                            style={{ background: meta.accent }}
                          >
                            {goal.year} Goal
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                              meta.isCurrent
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : 'border-slate-200/80 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300'
                            }`}
                          >
                            {meta.isCurrent && (
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                            )}
                            {meta.status}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight uppercase">
                          {goal.title}
                        </h3>
                      </div>

                      <p className="relative z-10 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                        {goal.description}
                      </p>

                      {meta.tags.length > 0 && (
                        <div className="relative z-10 mt-3 pt-2.5 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center gap-1.5">
                          {meta.tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center rounded-full border border-purple-200/70 bg-purple-50/70 px-2 py-0.5 text-[10px] font-bold text-[#582090] dark:border-purple-400/25 dark:bg-purple-500/10 dark:text-[#d8b4fe]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Compact Roadmap Controls & Action Footer */}
          <div className="relative z-10 mt-6 pt-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-5xl mx-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveGoalIndex((i) => Math.max(0, i - 1))}
                  disabled={activeGoalIndex === 0}
                  aria-label="Previous milestone"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#582090] hover:text-[#582090] disabled:opacity-40 disabled:cursor-not-allowed dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 transition cursor-pointer"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGoalIndex((i) => Math.min(FUTURE_GOALS.length - 1, i + 1))}
                  disabled={activeGoalIndex === FUTURE_GOALS.length - 1}
                  aria-label="Next milestone"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#582090] hover:text-[#582090] disabled:opacity-40 disabled:cursor-not-allowed dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 transition cursor-pointer"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
              <p className="truncate text-[11px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                Phase {activeGoalIndex + 1} of {FUTURE_GOALS.length} ·{' '}
                <span className="text-slate-900 dark:text-white font-black">
                  {FUTURE_GOALS[activeGoalIndex]?.year}: {FUTURE_GOALS[activeGoalIndex]?.title}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => onViewChange('contact')}
              style={{ background: '#582090', color: '#ffffff' }}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[11px] font-black uppercase tracking-wider shadow-md hover:-translate-y-0.5 transition cursor-pointer shrink-0"
            >
              Build With Us in 2026
              <ArrowUpRight size={13} />
            </button>
          </div>
        </section>

        {/* 3.5 IN THE NEWS & MEDIA COVERAGE */}
        <NewsSection onViewChange={onViewChange} />

        {/* 4. OFFICE REGION MAP INDICATOR / BRIEF INFO */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch bg-white dark:bg-purple-950 border border-purple-900 rounded-sm p-4 sm:p-6 lg:p-8 text-left shadow-md overflow-hidden relative"
        >
          <div className="absolute inset-0 opacity-[0.07] pointer-events-none [background-size:18px_18px]"></div>

          <div className="lg:col-span-5 relative min-h-[260px] overflow-hidden rounded-sm border border-[#582090]/70 bg-purple-900/50 shadow-lg">
            <AnimatePresence mode="wait">
              <motion.img
                key={DELHI_LOCATION_SLIDES[activeLocationSlide].src}
                src={enhanceImageUrl(DELHI_LOCATION_SLIDES[activeLocationSlide].src, { width: 900, quality: 90 })}
                srcSet={enhancedSrcSet(DELHI_LOCATION_SLIDES[activeLocationSlide].src, [520, 760, 960, 1200], { quality: 90 })}
                sizes="(min-width: 1024px) 42vw, 100vw"
                alt={DELHI_LOCATION_SLIDES[activeLocationSlide].alt}
                className="image-enhanced image-enhanced-photo absolute inset-0 h-full w-full object-cover"
                loading="lazy"
                decoding="async"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                referrerPolicy="no-referrer"
              />
            </AnimatePresence>
            <div className="absolute inset-0 bg-[#582090]"></div>
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-200 block">Delhi NCR Operations</span>
                  {/* changes3565 */}
                  <span
                    className="text-sm sm:text-base font-white uppercase tracking-tight"
                    style={{ color: '#ffffff' }}
                  >
                    Rohini HQ + Modinagar Office
                  </span>
                </div>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {DELHI_LOCATION_SLIDES.map((slide, index) => (
                    <span
                      key={slide.src}
                      className={`h-1.5 rounded-full transition-all duration-300 ${index === activeLocationSlide ? 'w-6 bg-white' : 'w-1.5 bg-white/45'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 relative z-10 bg-white/95 dark:bg-slate-950/80 border border-white/30 dark:border-[#582090]/40 rounded-sm p-5 sm:p-6 lg:p-8 shadow-lg">
            <span className="text-[10px] font-black text-[#582090] dark:text-[#d8b4fe] uppercase tracking-widest block mb-2">Our Base</span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
              Headquarters &amp; Office
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed max-w-2xl">
              From our Delhi NCR presence, MaVionix India Private Limited coordinates product strategy, automation builds, support workflows, and remote integrations for clients globally.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-5 pt-4 border-t border-slate-200 dark:border-white/10">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#582090] dark:text-[#d8b4fe]" />
                  <span className="text-[10px] font-bold text-[#582090] dark:text-[#d8b4fe] uppercase tracking-widest">Headquarters</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">HQ: A-1/86, Sector-17,<br /> Rohini, Delhi - 110085</p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-300">Pincode: 110085</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#582090] dark:text-[#d8b4fe]" />
                  <span className="text-[10px] font-bold text-[#582090] dark:text-[#d8b4fe] uppercase tracking-widest">Office</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Modinagar, Ghaziabad</p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-300">Pincode: 201204</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-purple-100 dark:border-purple-800/60 pt-5">
              <div>
                <span className="text-[10px] text-[#582090] dark:text-[#d8b4fe] font-black uppercase tracking-wider block">Coordination Desk</span>
                <a href="mailto:contactmavionix@gmail.com" className="inline-flex items-center gap-2 text-sm sm:text-base font-black text-slate-900 dark:text-white hover:text-[#582090] dark:hover:text-purple-200 mt-1">
                  <Mail size={15} />
                  contactmavionix@gmail.com
                </a>
                <a href="tel:+917065132579" className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-bold mt-1 hover:text-[#582090] dark:hover:text-purple-200">
                  <Phone size={14} />
                  WhatsApp: +91 70651-32579
                </a>
              </div>

              <button
                onClick={() => onViewChange('contact')}
                className="px-6 py-3 rounded-sm bg-slate-950 dark:bg-[#6d28d9] text-white font-black text-xs uppercase tracking-wider shadow-sm hover:bg-[#401070] active:scale-[0.99] transition-transform inline-flex items-center justify-center gap-2"
              >
                Contact Support
                <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
