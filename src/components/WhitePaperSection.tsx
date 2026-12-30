import {
  ArrowRight,
  BarChart3,
  Bot,
  Brain,
  Building2,
  FileText,
  Globe2,
  Layers3,
  Megaphone,
  Palette,
  Sparkles,
  Target,
  Users2,
} from 'lucide-react';
import PageHero from './ui/PageHero';

interface WhitePaperSectionProps {
  onViewChange: (view: string, slug?: string) => void;
}

const marketLandscape = [
  {
    icon: Globe2,
    domain: 'Website Development',
    size: 'USD 9.4B (India, 2026)',
    cagr: '12–15%',
    driver: 'Post-COVID SaaS & e-commerce growth',
  },
  {
    icon: Bot,
    domain: 'AI Chatbots & Automation',
    size: 'USD 27.3B (Global, 2030)',
    cagr: '~23%',
    driver: 'LLM adoption replacing rule-based bots',
  },
  {
    icon: Layers3,
    domain: 'AI Workflow Automation',
    size: 'High-growth category',
    cagr: '20%+',
    driver: 'Operational efficiency mandates',
  },
  {
    icon: FileText,
    domain: 'AI Content & Web Visibility',
    size: 'USD 150B SEO by 2030',
    cagr: '~17%',
    driver: 'Search-first buyer behaviour',
  },
  {
    icon: Users2,
    domain: 'AI Recruitment Solutions',
    size: 'USD 28–40B by 2030',
    cagr: '10–13%',
    driver: 'AI screening & conversational recruitment',
  },
  {
    icon: Palette,
    domain: 'Web UI/UX & Interfaces',
    size: 'USD 48B (Global design services)',
    cagr: '7–10%',
    driver: 'Web interface & SaaS UI demand',
  },
];

const marketTrends = [
  {
    icon: Brain,
    title: 'AI Is Now Table Stakes',
    description:
      'Buyers no longer see AI as a premium add-on — from chatbots to content workflows to workflow automation, they expect intelligent, LLM-backed AI Solutions built into every platform from day one.',
  },
  {
    icon: Building2,
    title: 'Fragmented Vendor Fatigue',
    description:
      'Most growing businesses juggle 3–7 separate vendors for their website, web UI, chatbots, and automation — creating coordination overhead, inconsistent user experiences, and duplicated spend.',
  },
  {
    icon: Sparkles,
    title: 'Managed Services Over DIY Tools',
    description:
      'The market is full of self-serve SaaS platforms, but far fewer partners who will actually build, document, and manage the solution - a gap that favours hands-on, service-led delivery.',
  },
  {
    icon: Target,
    title: 'Pricing Transparency as a Differentiator',
    description:
      'Many established platforms gate pricing behind sales calls. Businesses evaluating vendors increasingly favour partners who publish clear, upfront pricing they can self-qualify against.',
  },
  {
    icon: Megaphone,
    title: 'Regional & Multilingual Demand',
    description:
      "India's Hindi and regional-language internet user base is growing faster than English-first adoption, creating real demand for WhatsApp-native, multilingual AI Solutions and websites.",
  },
  {
    icon: BarChart3,
    title: 'SMEs Are Underserved at the Middle',
    description:
      'The market splits sharply between expensive enterprise platforms and inconsistent freelancers - leaving a wide-open middle ground for quality, affordable, professionally delivered work.',
  },
];

const positioningPillars = [
  {
    pillar: 'Quality',
    reality: 'Enterprise-grade quality usually requires enterprise-sized budgets.',
    promise: 'Enterprise-grade delivery at startup- and SME-friendly pricing.',
  },
  {
    pillar: 'Completeness',
    reality: 'Clients typically manage several separate vendors for websites, AI chatbots, and automation.',
    promise: 'One focused partner delivering AI Solutions and Website Development under one roof.',
  },
  {
    pillar: 'Transparency',
    reality: 'Many platforms hide pricing behind discovery calls and sales pipelines.',
    promise: 'Clear, published packages and deliverables - no guesswork required.',
  },
  {
    pillar: 'Management',
    reality: 'DIY SaaS tools require clients to learn, configure, and maintain them.',
    promise: 'We build it, document it, and manage it - not just hand over a tool.',
  },
  {
    pillar: 'Local Understanding',
    reality: 'Global platforms often overlook Indian market nuances and language needs.',
    promise: 'Built for India: WhatsApp-native, Hindi-ready, and locally responsive.',
  },
];

const usps = [
  {
    title: 'The Smart Agency',
    statement:
      'Combining the code quality and process discipline of large IT firms with the speed, pricing, and personal care of a boutique studio.',
    audience: 'SMEs wanting enterprise quality without enterprise cost',
  },
  {
    title: 'Managed Operations, Not Just Tools',
    statement:
      'Your chatbot and workflows built, documented, and managed - not just another DIY builder you have to learn yourself.',
    audience: 'Non-technical founders and operations managers',
  },
  {
    title: 'Agnostic AI Brains',
    statement: "Choose your AI model - OpenAI, Claude, or Gemini. Your intelligence, your choice.",
    audience: 'Tech-aware startups and product teams',
  },
  {
    title: 'Zero Platform Fragmentation',
    statement:
      'From high-converting websites to WhatsApp AI bots and workflow automation — one specialized partner, one invoice, zero platform confusion.',
    audience: 'Busy founders managing multiple agencies',
  },
  {
    title: 'Regional India Ready',
    statement:
      "Built for Bharat — Hindi-ready AI chatbots, localized websites, and WhatsApp automations that speak your customers' language.",
    audience: 'Tier 2 city businesses and regional brands',
  },
  {
    title: 'Low-Risk First Step',
    statement:
      "A short, focused diagnostic that maps your biggest automation or digital opportunity before you commit to a full engagement.",
    audience: 'Risk-averse decision makers evaluating a new partner',
  },
];

function SectionIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="text-xs font-black uppercase tracking-[0.22em] text-[#582090] dark:text-[#d8b4fe]">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-black tracking-tight uppercase sm:text-4xl text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-400">{text}</p>
    </div>
  );
}

export default function WhitePaperSection({ onViewChange }: WhitePaperSectionProps) {
  return (
    <div className="w-full bg-white dark:bg-[#07070f]">
      <PageHero
        badge={
          <>
            <FileText size={12} />
            White Paper
          </>
        }
        title={
          <>
            Where <span className="text-gradient-royal">MaVionix India Private Limited</span> stands in a{' '}
            <span className="text-gradient-lead">fragmented digital market</span>
          </>
        }
        description="A look at the digital services landscape MaVionix India Private Limited operates in — market size and growth across our core domains, the trends reshaping buyer expectations, and how we've chosen to position ourselves within it."
        actions={
          <div className="flex flex-row flex-nowrap sm:flex-wrap items-center justify-center gap-2 sm:gap-3">
            <button
              onClick={() => onViewChange('contact')}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-slate-950 px-3.5 py-2.5 sm:px-5 sm:py-3 text-[11px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider text-white transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-[#6d28d9] dark:text-white cursor-pointer"
            >
              Talk to us
              <ArrowRight size={14} className="shrink-0 sm:w-4 sm:h-4" />
            </button>
            <button
              onClick={() => onViewChange('services')}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-purple-200 bg-white px-3.5 py-2.5 sm:px-5 sm:py-3 text-[11px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider text-[#582090] shadow-sm transition hover:-translate-y-0.5 hover:border-[#582090] hover:shadow-lg dark:border-purple-400/35 dark:bg-slate-950/90 dark:text-[#d8b4fe] cursor-pointer"
            >
              View services
            </button>
          </div>
        }
        stats={[
          { value: '2', label: 'Core Services' },
          { value: '20%+', label: 'CAGR in Automation' },
          { value: '1', label: 'Unified Delivery Partner' },
        ]}
        className="border-b-0 pb-0"
      />

      {/* Introduction */}
      <div className="reveal-up mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 lg:px-8">
        <p className="text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
          The broader digital services market — spanning web development, AI chatbots, workflow automation, AI content workflows, technical search visibility, and web UI/UX — is large, fast-growing, and increasingly shaped by AI. Yet most businesses experience it as fragmented: a different vendor for the website, another for the chatbot, another for automation, and no one owning the outcome end-to-end. This white paper summarizes what our research into these markets shows, and why MaVionix India Private Limited focuses exclusively on <strong>AI Solutions</strong> and <strong>Website Development</strong>.
        </p>
      </div>

      {/* Market Landscape */}
      <div className="reveal-up mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <SectionIntro
          eyebrow="Market Landscape"
          title="Growth across AI & web domains"
          text="The technology segments surrounding MaVionix India Private Limited's two core services — AI Solutions and Website Development — are experiencing strong growth driven by AI adoption and digital transformation."
        />
        <div className="reveal-up mt-10 overflow-x-auto mvx-modal-scroll rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
                <th className="px-5 py-3 font-black uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">Domain</th>
                <th className="px-5 py-3 font-black uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">Market Size</th>
                <th className="px-5 py-3 font-black uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">CAGR</th>
                <th className="px-5 py-3 font-black uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">Key Growth Driver</th>
              </tr>
            </thead>
            <tbody>
              {marketLandscape.map((row, index) => {
                const Icon = row.icon;
                return (
                  <tr
                    key={row.domain}
                    className="reveal-right border-b border-slate-100 last:border-0 dark:border-slate-900"
                  >
                    <td className="px-5 py-4 font-bold text-slate-950 dark:text-white">
                      <span className="reveal-up inline-flex items-center gap-2">
                        <Icon size={16} className="text-purple-600 dark:text-[#d8b4fe]" />
                        {row.domain}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{row.size}</td>
                    <td className="px-5 py-4 text-[#582090] dark:text-[#d8b4fe]">{row.cagr}</td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{row.driver}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="reveal-up mt-4 text-center text-xs text-slate-400 dark:text-slate-500">
          Figures synthesized from public industry research (Grand View Research, Nasscom, and comparable market
          studies) as of 2026.
        </p>
      </div>

      {/* Market Trends */}
      <div className="border-t border-slate-100 bg-slate-50/60 py-11 dark:border-slate-900 dark:bg-slate-950/40">
        <div className="reveal-up mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionIntro
            eyebrow="What We're Seeing"
            title="Trends reshaping buyer expectations"
            text="Patterns that show up consistently across every domain we operate in."
          />
          <div className="reveal-up mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {marketTrends.map((item, index) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="reveal rounded-lg border border-slate-200 bg-white p-5 shadow-xl transition hover:-translate-y-1 hover:shadow-2xl dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-sm bg-purple-50 text-[#582090] dark:bg-purple-950/40 dark:text-[#d8b4fe]">
                    <Icon size={20} />
                  </div>
                  <h3 className="reveal-up text-lg font-black text-slate-950 dark:text-white">{item.title}</h3>
                  <p className="reveal-up mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Where MaVionix India Private Limited Stands */}
      <div className="reveal-up mx-auto max-w-7xl px-4 py-11 sm:px-6 lg:px-8">
        <SectionIntro
          eyebrow="Where We Stand"
          title="Positioned between boutique and enterprise"
          text="The market splits sharply between expensive enterprise platforms on one end and inconsistent, unsupported freelance work on the other - leaving a wide gap in the middle for reliable, professionally delivered, fairly priced work. That's the space MaVionix India Private Limited has chosen to occupy: high-quality delivery, transparent pricing, and a single point of accountability across every service we offer."
        />
        <div className="reveal-up mt-10 overflow-x-auto mvx-modal-scroll rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
                <th className="px-5 py-3 font-black uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">Pillar</th>
                <th className="px-5 py-3 font-black uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">Current Market Reality</th>
                <th className="px-5 py-3 font-black uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">The MaVionix India Private Limited Promise</th>
              </tr>
            </thead>
            <tbody>
              {positioningPillars.map((row, index) => (
                <tr
                  key={row.pillar}
                  className="reveal border-b border-slate-100 last:border-0 dark:border-slate-900"
                >
                  <td className="px-5 py-4 font-bold text-slate-950 dark:text-white">{row.pillar}</td>
                  <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{row.reality}</td>
                  <td className="px-5 py-4 text-[#582090] dark:text-[#d8b4fe]">{row.promise}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* USPs */}
      <div className="reveal-up border-t border-slate-100 bg-slate-50/60 py-11 dark:border-slate-900 dark:bg-slate-950/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionIntro
            eyebrow="What Sets Us Apart"
            title="Our positioning, in our own words"
            text="Six statements that summarize how MaVionix India Private Limited differentiates itself in a crowded market."
          />
          <div className="reveal-up mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {usps.map((item, index) => (
              <article
                key={item.title}
                className="reveal-up rounded-lg border border-slate-200 bg-white p-5 shadow-xl transition hover:-translate-y-1 hover:shadow-2xl dark:border-slate-800 dark:bg-slate-950"
              >
                <h3 className="text-lg font-black text-slate-950 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.statement}</p>
                <p className="mt-4 text-[11px] font-black uppercase tracking-[0.14em] text-[#582090] dark:text-[#d8b4fe]">
                  {item.audience}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>

      
    </div>
  );
}
