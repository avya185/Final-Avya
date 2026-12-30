import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { ShieldCheck } from 'lucide-react';

export interface BotGuardPayload {
  turnstileToken: string;
  company_website_hp: string;
  formStartedAt: number;
}

interface RemoteBotConfig {
  turnstileEnabled: boolean;
  siteKey: string | null;
}

let cachedBotConfig: RemoteBotConfig | null = null;
let pendingBotConfigPromise: Promise<RemoteBotConfig> | null = null;

function getBuildSiteKey(): string | null {
  const key = String((import.meta as any).env?.VITE_TURNSTILE_SITE_KEY || '').trim();
  if (!key || key.length < 8 || /placeholder|your_site_key/i.test(key)) return null;
  return key;
}

async function loadBotConfig(): Promise<RemoteBotConfig> {
  if (cachedBotConfig) return cachedBotConfig;
  if (!pendingBotConfigPromise) {
    pendingBotConfigPromise = fetch('/api/security/bot-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const resolved: RemoteBotConfig = {
          turnstileEnabled: Boolean(data?.turnstileEnabled && data?.siteKey),
          siteKey: data?.turnstileEnabled && data?.siteKey ? String(data.siteKey) : getBuildSiteKey(),
        };
        cachedBotConfig = resolved;
        return resolved;
      })
      .catch(() => {
        const fallbackKey = getBuildSiteKey();
        const fallback: RemoteBotConfig = {
          turnstileEnabled: Boolean(fallbackKey),
          siteKey: fallbackKey,
        };
        cachedBotConfig = fallback;
        return fallback;
      });
  }
  return pendingBotConfigPromise;
}

export function useBotGuard() {
  const widgetRef = useRef<TurnstileInstance | undefined>(undefined);
  const [siteKey, setSiteKey] = useState<string | null>(() => getBuildSiteKey());
  const [turnstileEnabled, setTurnstileEnabled] = useState<boolean>(() => Boolean(getBuildSiteKey()));
  const [token, setToken] = useState<string>('');
  const [honeypot, setHoneypot] = useState<string>('');
  const [error, setError] = useState<string>('');
  const mountedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    let active = true;
    loadBotConfig().then((cfg) => {
      if (!active) return;
      setTurnstileEnabled(cfg.turnstileEnabled && Boolean(cfg.siteKey));
      setSiteKey(cfg.siteKey);
    });
    return () => {
      active = false;
    };
  }, []);

  const reset = useCallback(() => {
    setToken('');
    setError('');
    setHoneypot('');
    mountedAtRef.current = Date.now();
    try {
      widgetRef.current?.reset();
    } catch {
      // Widget not mounted
    }
  }, []);

  const getPayload = useCallback((): BotGuardPayload => {
    return {
      turnstileToken: token,
      company_website_hp: honeypot,
      formStartedAt: mountedAtRef.current,
    };
  }, [token, honeypot]);

  const canSubmit = !turnstileEnabled || Boolean(token);

  return {
    widgetRef,
    turnstileEnabled,
    siteKey,
    token,
    setToken,
    honeypot,
    setHoneypot,
    error,
    setError,
    canSubmit,
    reset,
    getPayload,
  };
}

export type BotGuardState = ReturnType<typeof useBotGuard>;

interface BotGuardFieldProps {
  guard: BotGuardState;
  action?: string;
  theme?: 'light' | 'dark' | 'auto';
  compact?: boolean;
}

export default function BotGuardField({
  guard,
  action = 'submit',
  theme = 'auto',
  compact = false,
}: BotGuardFieldProps) {
  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {/* Offscreen honeypot trap — real users never interact with this field */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
        }}
      >
        <label htmlFor={`mvx-hp-${action}`}>Company Website</label>
        <input
          id={`mvx-hp-${action}`}
          type="text"
          name="company_website_hp"
          tabIndex={-1}
          autoComplete="new-password"
          value={guard.honeypot}
          onChange={(e) => guard.setHoneypot(e.target.value)}
        />
      </div>

      {guard.turnstileEnabled && guard.siteKey ? (
        <div className="flex flex-col items-start gap-1">
          <Turnstile
            ref={guard.widgetRef}
            siteKey={guard.siteKey}
            onSuccess={(nextToken) => {
              guard.setToken(nextToken);
              guard.setError('');
            }}
            onExpire={() => {
              guard.setToken('');
              guard.setError('Verification expired. Please verify again.');
            }}
            onError={() => {
              guard.setToken('');
              guard.setError('Bot check failed to load. Please retry.');
            }}
            options={{
              action,
              theme,
              size: 'flexible',
            }}
          />
          {guard.error && (
            <p
              role="alert"
              style={{ textShadow: 'none' }}
              className="text-[11px] font-semibold text-rose-600 dark:text-rose-400"
            >
              {guard.error}
            </p>
          )}
        </div>
      ) : (
        <p
          style={{ textShadow: 'none' }}
          className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-slate-500 dark:text-slate-400"
        >
          <ShieldCheck size={12} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>Protected by MaVionix Bot Guard (honeypot, timing &amp; rate-limit shield)</span>
        </p>
      )}
    </div>
  );
}
