import { Newspaper, ArrowUpRight, Sparkles, ExternalLink, Globe } from 'lucide-react';
import { motion } from 'motion/react';

export interface NewsArticle {
  id: string;
  publication: string;
  publicationDomain: string;
  category: string;
  title: string;
  summary: string;
  url: string;
  highlights: string[];
}

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'a2zinsider-ai-digital-transformation',
    publication: 'A2Z Insider',
    publicationDomain: 'a2zinsider.com',
    category: 'Press Feature',
    title: 'MaVionix India Private Limited Aims to Make AI and Digital Transformation More Accessible to Businesses',
    summary:
      'A2Z Insider highlights MaVionix India Private Limited’s mission to make technology solve real business problems without unnecessary complexity — helping growing and underserved enterprises adopt practical AI Solutions, Website Development, and automation workflows.',
    url: 'https://a2zinsider.com/mavionix-aims-to-make-ai-and-digital-transformation-more-accessible-to-businesses/',
    highlights: ['AI Solutions', 'Website Development', 'Business Automation'],
  },
];

interface NewsSectionProps {
  compact?: boolean;
  onViewChange?: (view: string) => void;
}

export default function NewsSection({ compact = false, onViewChange }: NewsSectionProps) {
  return (
    <section
      className={compact ? 'py-8 sm:py-9 relative' : 'mb-7 relative'}
      aria-labelledby="news-press-heading"
    >
      <div className={compact ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10' : 'relative z-10'}>
        <div className="mvx-no-tilt relative overflow-hidden rounded-2xl border border-purple-200/75 dark:border-[#582090]/25 bg-[#fbfbfe] dark:bg-[#090b16] p-5 sm:p-7 shadow-lg">
          {/* Top gradient accent hairline */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
            style={{ background: '#582090' }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full opacity-15 dark:opacity-20"
            style={{ background: 'none' }}
            aria-hidden="true"
          />

          {/* Section header */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-purple-50/90 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#582090] dark:border-purple-400/30 dark:bg-purple-500/15 dark:text-[#d8b4fe]">
                <Newspaper size={12} />
                In The News · Media Coverage
              </span>
              <h2
                id="news-press-heading"
                className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-900 dark:text-white"
              >
                Press &amp; <span className="text-gradient-royal">Newsroom</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Featured stories covering how MaVionix India Private Limited makes AI Solutions and Website Development practical and accessible for modern businesses.
              </p>
            </div>

            {onViewChange && (
              <button
                type="button"
                onClick={() => onViewChange('contact')}
                className="inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap text-xs font-black uppercase tracking-wider text-[#582090] hover:text-purple-900 dark:text-[#d8b4fe] dark:hover:text-[#e9d5ff] transition cursor-pointer"
              >
                Media Inquiries
                <ArrowUpRight size={14} />
              </button>
            )}
          </div>

          {/* News cards */}
          <div className="relative z-10 grid grid-cols-1 gap-4">
            {NEWS_ARTICLES.map((article, idx) => (
              <motion.article
                key={article.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="group relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0e1222] p-5 sm:p-6 shadow-sm hover:border-[#582090]/70 dark:hover:border-[#c878f8] transition-all duration-200"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 max-w-3xl">
                    <div className="w-full sm:w-56 md:w-64 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-[#2c2044] bg-[#100820]">
                      <img
                        src="/news-maanya-tyagi.jpg"
                        alt="Maanya Tyagi, Founder of MaVionix India Private Limited, at the MaVionix desk"
                        className="w-full aspect-[16/9] object-cover object-top"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="space-y-3">
                    {/* Publication meta row */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white"
                        style={{ background: '#582090' }}
                      >
                        <Sparkles size={11} />
                        {article.publication}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        {article.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <Globe size={12} />
                        {article.publicationDomain}
                      </span>
                    </div>

                    {/* Headline */}
                    <h3 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white tracking-tight leading-snug group-hover:text-[#582090] dark:group-hover:text-cyan-300 transition-colors">
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="focus:outline-none focus-visible:underline"
                      >
                        {article.title}
                      </a>
                    </h3>

                    {/* Summary */}
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {article.summary}
                    </p>

                    {/* Grounded topic tags */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {article.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center rounded-full border border-purple-200/70 bg-purple-50/70 px-2.5 py-0.5 text-[10px] font-bold text-[#582090] dark:border-purple-400/25 dark:bg-purple-500/10 dark:text-[#d8b4fe]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    </div>
                  </div>

                  {/* External CTA */}
                  <div className="flex items-center lg:flex-col lg:items-end justify-between lg:justify-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-white/10">
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ background: '#582090', color: '#ffffff' }}
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider shadow-md hover:-translate-y-0.5 transition"
                      aria-label={`Read full article on ${article.publication}`}
                    >
                      Read Full Article
                      <ExternalLink size={14} />
                    </a>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      External Publication
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
