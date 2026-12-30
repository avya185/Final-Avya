import { useState, useEffect, type ChangeEvent } from "react";
import { motion, AnimatePresence } from "motion/react";

type ConsentState = {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
};

type CookieConsentProps = {
  onViewChange: (view: string) => void;
};

const STORAGE_KEY = "mavionix_cookie_consent";

export function getConsent(): ConsentState | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}



export default function CookieConsent({ onViewChange }: CookieConsentProps) {
  const [visible, setVisible] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!getConsent()) setVisible(true);
  }, []);

  const save = (state: Omit<ConsentState, "timestamp">) => {
    const consent: ConsentState = { ...state, timestamp: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    setVisible(false);
  };
  const dismiss = () => setVisible(false);

  const acceptAll = () => save({ necessary: true, analytics: true, marketing: true });
  const rejectAll = () => save({ necessary: true, analytics: false, marketing: false });
  const savePreferences = () => save({ necessary: true, analytics, marketing });

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          style={{ position: "fixed", zIndex: 90 }}
          className="inset-x-0 mx-auto bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.5rem))] sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] w-[calc(100vw-24px)] max-w-2xl"
        >
          <div
            className="relative rounded-2xl shadow-xl border px-4 py-2.5 pr-9 sm:px-5 sm:py-3 sm:pr-10 backdrop-blur-xl bg-white/90 dark:bg-[#0d0f1a]/92 border-[#C800FF33] dark:border-[#C800FF55] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
          >
            <p className="text-xs text-gray-800 dark:text-gray-100 leading-snug">
              We use cookies to improve your experience.{" "}
              <button className="underline font-bold text-[#6d28d9] dark:text-[#c084fc]" onClick={() => onViewChange('cookie-policy')}>Cookie Policy</button>
            </p>
            <button
              onClick={dismiss}
              aria-label="Dismiss cookie notice"
              className="absolute top-2.5 right-3 text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-200"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>

            {showCustomize && (
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                  <input type="checkbox" checked disabled />
                  Necessary
                </label>
                <label className="flex items-center gap-1.5 text-gray-800 dark:text-gray-100">
                  <input
                    type="checkbox"
                    checked={analytics}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setAnalytics(e.target.checked)}
                  />
                  Analytics
                </label>
                <label className="flex items-center gap-1.5 text-gray-800 dark:text-gray-100">
                  <input
                    type="checkbox"
                    checked={marketing}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setMarketing(e.target.checked)}
                  />
                  Marketing
                </label>
              </div>
            )}

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={acceptAll}
                className="px-3 py-1.5 rounded-full text-white text-[11px] font-bold dark:bg-[#6d28d9] bg-slate-950 hover:opacity-90"
              >
                Accept All
              </button>
              <button
                onClick={rejectAll}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[#6d28d9] text-[#6d28d9] dark:text-[#c084fc] dark:border-[#a855f7]"
              >
                Reject
              </button>
              {!showCustomize ? (
                <button
                  onClick={() => setShowCustomize(true)}
                  className="px-2 py-1.5 rounded-full text-[11px] font-semibold text-gray-600 dark:text-gray-300 hover:underline"
                >
                  Customize
                </button>
              ) : (
                <button
                  onClick={savePreferences}
                  className="px-2 py-1.5 rounded-full text-[11px] font-semibold underline text-gray-600 dark:text-gray-300"
                >
                  Save
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}