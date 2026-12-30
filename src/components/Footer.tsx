import React from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Globe,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  ArrowUpRight,
  ArrowUp,
  ShieldCheck,
  BadgeCheck,
  MessageCircle,
  Cpu,
  Code2,
  Clock,
  Lock,
  Sparkles,
} from 'lucide-react';

interface FooterProps {
  onViewChange: (view: string) => void;
}

const EXPLORE_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'industries', label: 'Industries' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'contact', label: 'Contact', highlight: true },
];

const COMPANY_LINKS = [
  { id: 'about', label: 'About Us' },
  { id: 'careers', label: 'Careers' },
  { id: 'blog', label: 'Blog' },
  { id: 'faq', label: 'FAQ' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'whitepaper', label: 'White Paper' },
  { id: 'login', label: 'AI Academy (Login)' },
];

const CAPABILITY_LINKS = [
  { id: 'services', label: 'Custom Web Apps & E-Commerce' },
  { id: 'services', label: 'AI Chatbots & RAG Agents' },
  { id: 'services', label: 'n8n & Make AI Automation' },
];

const SOCIAL_LINKS = [
  {
    href: 'https://www.facebook.com/profile.php?id=61579205461137',
    label: 'Visit MaVionix India Private Limited Facebook channel',
    Icon: Facebook,
  },
  {
    href: 'https://www.instagram.com/mavionix.ai/',
    label: 'Visit MaVionix India Private Limited Instagram feed',
    Icon: Instagram,
  },
  {
    href: 'https://www.linkedin.com/company/mavionix-ai/',
    label: 'Visit MaVionix India Private Limited LinkedIn corporate portal',
    Icon: Linkedin,
  },
  {
    href: 'https://x.com/mavionix',
    label: 'Visit MaVionix India Private Limited X (Twitter) profile',
    Icon: Twitter,
  },
];

const LEGAL_LINKS = [
  { id: 'terms-of-engagement', label: 'Terms of Engagement' },
  { id: 'terms-and-conditions', label: 'Terms And Conditions' },
  { id: 'privacy-principles', label: 'Privacy Principles' },
  { id: 'professional-disclaimer', label: 'Professional Disclaimer' },
];

export default function Footer({ onViewChange }: FooterProps) {
  const currentYear = new Date().getFullYear();

  const handleLinkClick = (viewId: string) => {
    onViewChange(viewId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      className="relative bg-[#f1ecfa] text-slate-600 dark:text-slate-300 pt-8 sm:pt-9 pb-6 border-t border-purple-200/70 dark:border-[#582090]/20 overflow-hidden"
      aria-label="MaVionix India Private Limited Footer"
    >
      {/* Top luminous gradient hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[#582090]/30 dark:bg-[#c878f8]/35"
        aria-hidden="true"
      />

      {/* Subtle dot texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035] [background-size:22px_22px] z-0"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Compact Horizontal CTA Banner aligned cleanly to the 12-col grid */}
        <div className="mvx-no-tilt relative rounded-2xl bg-white border border-purple-200/80 dark:border-[#582090]/25 p-4 sm:p-5 mb-7 shadow-xl overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#582090]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full opacity-20 dark:opacity-25"
            style={{ background: 'none' }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="max-w-2xl space-y-2.5">
              <span className="mvx-keep-color inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100/90 border border-purple-200 text-[#582090] dark:bg-purple-500/15 dark:border-purple-400/30 dark:text-[#d8b4fe] text-[10px] font-black uppercase tracking-[0.16em]">
                <ShieldCheck size={12} className="shrink-0 text-purple-600 dark:text-[#d8b4fe]" />
                Secure Engineering Partner
              </span>
              <h3 className="text-xl sm:text-2xl lg:text-[26px] font-black text-slate-950 dark:text-white tracking-tight leading-tight">
                Ready to Turn Your Ideas Into{' '}
                <span className="text-gradient-royal">
                  High-Performance Software?
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Share your goals, timeline, and budget. Our solution architects send a concrete milestone roadmap for your AI Solution or Website Development build within 24 hours.
              </p>
            </div>

            <div className="flex flex-col min-[420px]:flex-row lg:flex-col xl:flex-row items-stretch min-[420px]:items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleLinkClick('contact')}
                className="mvx-keep-color inline-flex items-center justify-center gap-2 whitespace-nowrap px-5 py-3 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-white bg-[#582090] shadow-lg shadow-purple-700/20 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                aria-label="Direct form project inquiry"
              >
                Consult Our Architects
                <ArrowUpRight size={16} className="shrink-0" />
              </button>

              <a
                href="https://wa.me/917065132579?text=Hi%20MaVionix%2C%20I%27d%20like%20to%20discuss%20an%20AI%20or%20Website%20project."
                target="_blank"
                rel="noopener noreferrer"
                className="mvx-keep-color inline-flex items-center justify-center gap-2 whitespace-nowrap px-5 py-3 rounded-xl text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/12 dark:hover:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-400/30 transition-all duration-200 hover:-translate-y-0.5"
                aria-label="Chat with MaVionix India Private Limited on WhatsApp"
              >
                <MessageCircle size={15} className="shrink-0" />
                WhatsApp Direct
              </a>
            </div>
          </div>

          {/* Micro trust strip */}
          <div className="relative z-10 mt-4 pt-3.5 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={12} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
              24h Scope Response
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock size={12} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
              NDA Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={12} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
              Clean TypeScript Delivery
            </span>
          </div>
        </div>

        {/* Balanced 12-Column Grid (3 + 2 + 2 + 2 + 3 = 12 on lg+) */}
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-5 gap-y-7 mb-7">
          {/* Brand Column (3 cols) */}
          <div className="col-span-2 lg:col-span-3 space-y-4">
            <button
              type="button"
              onClick={() => handleLinkClick('home')}
              className="inline-flex items-center gap-2.5 focus:outline-none cursor-pointer group"
            >
              <img
                src="/mavionix-logo.png"
                alt="MaVionix India Private Limited logo"
                className="h-11 w-11 object-contain object-center transition-transform duration-200 group-hover:scale-105"
              />
              <span className="flex flex-col items-start leading-none text-left">
                <span className="text-2xl font-black tracking-tight text-slate-950 dark:text-white leading-none">
                  MaVionix<span className="text-purple-600 dark:text-[#d8b4fe]">.</span>
                </span>
                <span className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#582090] dark:text-[#d8b4fe] leading-none">
                  India Private Limited
                </span>
              </span>
            </button>

            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs font-medium">
              Specializing exclusively in AI Solutions and Website Development — fast web platforms, UI/UX interfaces, conversational AI assistants, and workflow automation built with accuracy and security.
            </p>

            {/* Certifications */}
            <div className="space-y-1.5 pt-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-300">
                <BadgeCheck size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                Govt. of India MSME Registered
              </div>
              <div className="flex items-center gap-1.5 pl-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-[#582090] dark:bg-[#c878f8] shrink-0" aria-hidden="true" />
                DPIIT Startup India Applied
              </div>
            </div>

            {/* Social Links */}
            <div className="flex items-center gap-2 pt-2">
              {SOCIAL_LINKS.map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="mvx-keep-color flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-purple-200/80 text-[#582090] hover:bg-[#582090] hover:text-white hover:border-[#582090] dark:border-white/10 dark:text-slate-200 dark:hover:bg-[#582090] dark:hover:border-[#582090] dark:hover:text-white transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Navigation (2 cols) */}
          <div className="col-span-1 lg:col-span-2">
            <h4 className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-900 dark:text-white mb-4 relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-7 after:h-[2px] after:rounded-full after:bg-[#582090] dark:after:bg-[#c878f8]">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-[13px]">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(link.id)}
                    className={`group inline-flex items-center gap-1 transition-all duration-150 cursor-pointer ${
                      link.highlight
                        ? 'mvx-keep-color font-black text-[#582090] hover:text-purple-900 dark:text-[#d8b4fe] dark:hover:text-[#e9d5ff]'
                        : 'font-medium text-slate-600 hover:text-[#582090] dark:text-slate-300 dark:hover:text-[#e9d5ff] hover:translate-x-0.5'
                    }`}
                  >
                    {link.label}
                    {link.highlight && (
                      <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Resources (2 cols) */}
          <div className="col-span-1 lg:col-span-2">
            <h4 className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-900 dark:text-white mb-4 relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-7 after:h-[2px] after:rounded-full after:bg-[#582090] dark:after:bg-[#c878f8]">
              Company
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-[13px]">
              {COMPANY_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(link.id)}
                    className="font-medium text-slate-600 hover:text-[#582090] dark:text-slate-300 dark:hover:text-[#e9d5ff] hover:translate-x-0.5 transition-all duration-150 cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Core Services (2 cols) */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-2">
            <h4 className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-900 dark:text-white mb-4 relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-7 after:h-[2px] after:rounded-full after:bg-[#582090] dark:after:bg-[#c878f8]">
              Core Services
            </h4>
            <ul className="space-y-2 text-xs sm:text-[13px]">
              <li>
                <button
                  type="button"
                  onClick={() => handleLinkClick('services')}
                  className="mvx-keep-color w-full inline-flex items-center gap-2 rounded-lg border border-purple-200/80 bg-white px-2.5 py-2 text-left font-bold text-slate-900 hover:border-[#582090] hover:text-[#582090] dark:border-[#582090]/25 dark:text-white dark:hover:border-[#c878f8] dark:hover:text-[#e9d5ff] transition cursor-pointer"
                >
                  <Cpu size={14} className="shrink-0 text-purple-600 dark:text-[#d8b4fe]" />
                  <span>AI Solutions</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLinkClick('services')}
                  className="mvx-keep-color w-full inline-flex items-center gap-2 rounded-lg border border-purple-200/80 bg-white px-2.5 py-2 text-left font-bold text-slate-900 hover:border-[#582090] hover:text-[#582090] dark:border-[#582090]/25 dark:text-white dark:hover:border-[#c878f8] dark:hover:text-[#e9d5ff] transition cursor-pointer"
                >
                  <Code2 size={14} className="shrink-0 text-[#582090] dark:text-[#d8b4fe]" />
                  <span>Website Development</span>
                </button>
              </li>
            </ul>

            <ul className="mt-3 pt-3 border-t border-purple-200/60 dark:border-white/10 space-y-2 text-xs">
              {CAPABILITY_LINKS.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(item.id)}
                    className="text-left font-medium text-slate-600 hover:text-[#582090] dark:text-slate-400 dark:hover:text-[#e9d5ff] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Gateway (3 cols) */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-3">
            <h4 className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-900 dark:text-white mb-4 relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-7 after:h-[2px] after:rounded-full after:bg-[#582090] dark:after:bg-[#c878f8]">
              Contact Gateway
            </h4>
            <div className="space-y-3 text-xs sm:text-[13px]">
              <a
                href="https://www.mavionix.in"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3 rounded-xl border border-transparent hover:border-purple-200/80 hover:bg-purple-100/60 dark:hover:border-[#582090]/25 dark:hover:bg-purple-500/10 p-1.5 -m-1.5 transition"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[#582090] dark:bg-purple-500/15 dark:text-[#d8b4fe]">
                  <Globe size={15} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Website</div>
                  <div className="font-bold text-slate-800 group-hover:text-[#582090] dark:text-slate-100 dark:group-hover:text-cyan-300 truncate transition-colors">
                    www.mavionix.in
                  </div>
                </div>
              </a>

              <a
                href="mailto:contactmavionix@gmail.com"
                className="group flex items-start gap-3 rounded-xl border border-transparent hover:border-purple-200/80 hover:bg-purple-100/60 dark:hover:border-[#582090]/25 dark:hover:bg-purple-500/10 p-1.5 -m-1.5 transition"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[#582090] dark:bg-purple-500/15 dark:text-[#d8b4fe]">
                  <Mail size={15} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Direct Email</div>
                  <div className="font-bold text-slate-800 group-hover:text-[#582090] dark:text-slate-100 dark:group-hover:text-cyan-300 break-all transition-colors">
                    contactmavionix@gmail.com
                  </div>
                </div>
              </a>

              <a
                href="tel:+917065132579"
                className="group flex items-start gap-3 rounded-xl border border-transparent hover:border-purple-200/80 hover:bg-purple-100/60 dark:hover:border-[#582090]/25 dark:hover:bg-purple-500/10 p-1.5 -m-1.5 transition"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[#582090] dark:bg-purple-500/15 dark:text-[#d8b4fe]">
                  <Phone size={15} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Call / WhatsApp</div>
                  <div className="whitespace-nowrap font-bold tabular-nums text-slate-800 group-hover:text-[#582090] dark:text-slate-100 dark:group-hover:text-cyan-300 transition-colors">
                    +91 70651-32579
                  </div>
                </div>
              </a>

              <div className="flex items-start gap-3 p-1.5 -m-1.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-[#582090] dark:bg-purple-500/15 dark:text-[#d8b4fe]">
                  <MapPin size={15} />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Registered Locations</div>
                  <p className="text-xs leading-snug font-medium text-slate-600 dark:text-slate-300">
                    HQ: A-1/86, Sector-17, Rohini, Delhi - 110085
                  </p>
                  <p className="text-xs leading-snug font-medium text-slate-600 dark:text-slate-300">
                    Office: Modinagar, Ghaziabad - 201204
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright, Legal Links & Back-to-Top */}
        <div className="border-t border-purple-200/70 dark:border-white/10 pt-6 lg:pr-16 flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium text-center lg:text-left">
            &copy; {currentYear} MaVionix India Private Limited. All Rights Reserved. Govt. of India Registered Co.
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            {LEGAL_LINKS.map((item, idx) => (
              <React.Fragment key={item.id}>
                {idx > 0 && <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">&middot;</span>}
                <button
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className="hover:text-[#582090] dark:hover:text-[#e9d5ff] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </React.Fragment>
            ))}
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="mvx-keep-color inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-purple-200/80 bg-white px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 hover:border-[#582090] hover:text-[#582090] dark:border-white/15 dark:text-slate-200 dark:hover:border-[#c878f8] dark:hover:text-[#e9d5ff] transition cursor-pointer shadow-sm"
          >
            Top
            <ArrowUp size={13} />
          </button>
        </div>
      </div>
    </footer>
  );
}
