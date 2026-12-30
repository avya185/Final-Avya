import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Command, Cpu, Globe, Moon, Search, Sun, X } from 'lucide-react';
import { SERVICES } from '../../data';

interface CommandPaletteProps {
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  onViewChange: (view: string, slug?: string) => void;
}

interface PaletteItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  action: () => void;
}

export default function CommandPalette({ theme, onThemeToggle, onViewChange }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener('keydown', onKey);
    window.addEventListener('open-command-palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('open-command-palette', onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (view: string, slug?: string) => () => {
      onViewChange(view, slug);
      setOpen(false);
    };

    const core: PaletteItem[] = [
      { id: 'svc-ai', label: 'AI Solutions', group: 'Core Services', hint: '19 capabilities', action: go('services', 'AI Solutions') },
      { id: 'svc-web', label: 'Website Development', group: 'Core Services', hint: '17 capabilities', action: go('services', 'Website Development') },
      { id: 'nav-home', label: 'Home', group: 'Pages', action: go('home') },
      { id: 'nav-portfolio', label: 'Portfolio (21 Case Studies)', group: 'Pages', action: go('portfolio') },
      { id: 'nav-industries', label: 'Industries (10 Sectors)', group: 'Pages', action: go('industries') },
      { id: 'nav-blog', label: 'Blog (10 Articles)', group: 'Pages', action: go('blog') },
      { id: 'nav-faq', label: 'FAQ & Knowledge Base', group: 'Pages', action: go('faq') },
      { id: 'nav-about', label: 'About Us', group: 'Pages', action: go('about') },
      { id: 'nav-careers', label: 'Careers', group: 'Pages', action: go('careers') },
      { id: 'nav-achievements', label: 'Achievements', group: 'Pages', action: go('achievements') },
      { id: 'nav-whitepaper', label: 'White Paper', group: 'Pages', action: go('whitepaper') },
      { id: 'nav-contact', label: 'Start a Project / Contact', group: 'Pages', action: go('contact') },
      {
        id: 'act-theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        group: 'Actions',
        action: () => {
          onThemeToggle();
          setOpen(false);
        },
      },
    ];

    SERVICES.forEach((cat) => {
      cat.subs.forEach((sub) => {
        core.push({
          id: `sub-${cat.label}-${sub.label}`,
          label: sub.label,
          group: cat.label,
          hint: sub.timeline,
          action: go('services', cat.label),
        });
      });
    });

    return core;
  }, [onViewChange, onThemeToggle, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items.filter(
      (it) => it.label.toLowerCase().includes(q) || it.group.toLowerCase().includes(q)
    ).slice(0, 16);
  }, [items, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="mvx-modal-scrim fixed inset-0 z-[120] flex items-start justify-center pt-[8dvh] sm:pt-[12dvh] px-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick command palette"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="mvx-solid-modal w-full max-w-xl rounded-2xl border border-[#dfd8ec] dark:border-[#2c2044] bg-white dark:bg-[#100820] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <Search size={17} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to AI Solutions, Website Development, pages, or actions..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white outline-none border-none!"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label="Close quick jump"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-[60dvh] overflow-y-auto mvx-modal-scroll p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No matching results found.</p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-purple-50 dark:hover:bg-purple-500/15 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.group === 'AI Solutions' ? (
                        <Cpu size={14} className="text-purple-600 dark:text-[#d8b4fe] shrink-0" />
                      ) : item.group === 'Website Development' ? (
                        <Globe size={14} className="text-[#582090] dark:text-indigo-300 shrink-0" />
                      ) : item.id === 'act-theme' ? (
                        theme === 'dark' ? <Sun size={14} className="text-amber-500 shrink-0" /> : <Moon size={14} className="text-purple-600 shrink-0" />
                      ) : (
                        <Command size={13} className="text-slate-400 shrink-0" />
                      )}
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {item.hint || item.group}
                      </span>
                      <ArrowRight size={12} className="text-slate-300" />
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <span>Quick Navigator</span>
              <span>ESC to close &bull; Ctrl+K anytime</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
