import React, { useEffect, useState } from 'react';
import { init, send } from '@emailjs/browser';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  RefreshCw,
  ChevronDown,
} from 'lucide-react';
import CountryCodeSelect from './ui/CountryCodeSelect';
import BotGuardField, { useBotGuard } from './ui/BotGuardField';
import {
  CONTACT_EMAILJS_SERVICE_ID,
  CONTACT_EMAILJS_TEMPLATE_ID,
  CONTACT_EMAILJS_PUBLIC_KEY,
} from '../emailjsConfig';
import {
  detectLocalCountryIso2,
  detectUserCountryIso2,
  getCountryByIso2,
  getPhoneRule,
  sanitizeAndFormatPhoneInput,
  formatInternationalPhone,
  validateLocalPhone,
} from '../utils/locationPhone';

const RECIPIENT_EMAIL = 'contactmavionix@gmail.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const QUERY_TOPICS = [
  'General Query',
  'AI Solutions',
  'Website Development',
  'AI Solutions + Website Development',
] as const;

type SubmitStatus = 'idle' | 'sent' | 'saved_only' | 'error';

export default function QuickQueryCard() {
  const botGuard = useBotGuard();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryIso2, setCountryIso2] = useState<string>(() => detectLocalCountryIso2());
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState<string>('General Query');
  const [message, setMessage] = useState('');

  const [nameErr, setNameErr] = useState('');
  const [emailErr, setEmailErr] = useState('');
  const [phoneErr, setPhoneErr] = useState('');
  const [messageErr, setMessageErr] = useState('');
  const [formErr, setFormErr] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [statusNote, setStatusNote] = useState('');
  const [lastMailto, setLastMailto] = useState('');

  useEffect(() => {
    try {
      init(CONTACT_EMAILJS_PUBLIC_KEY);
    } catch {
      // EmailJS init failure will be handled on submit fallback
    }
    let active = true;
    detectUserCountryIso2()
      .then((iso2) => {
        if (active && iso2) setCountryIso2(iso2);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectedCountry = getCountryByIso2(countryIso2);
  const phoneRule = getPhoneRule(countryIso2);

  const buildMailtoHref = (
    qName: string,
    qEmail: string,
    qPhone: string,
    qTopic: string,
    qMessage: string
  ) => {
    const subject = `Quick Query (${qTopic}) — ${qName || 'Website Visitor'}`;
    const body = [
      `Name: ${qName}`,
      `Email: ${qEmail}`,
      qPhone ? `Phone: ${qPhone}` : null,
      `Topic: ${qTopic}`,
      '',
      qMessage,
    ]
      .filter((line) => line !== null)
      .join('\n');
    return `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const resetForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setTopic('General Query');
    setMessage('');
    setNameErr('');
    setEmailErr('');
    setPhoneErr('');
    setMessageErr('');
    setFormErr('');
    setStatus('idle');
    setStatusNote('');
    setLastMailto('');
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = sanitizeAndFormatPhoneInput(countryIso2, e.target.value);
    setPhone(formatted);
    setPhoneErr('');
  };

  const handleCountryChange = (nextIso2: string) => {
    setCountryIso2(nextIso2);
    if (phone) {
      setPhone(sanitizeAndFormatPhoneInput(nextIso2, phone));
    }
    setPhoneErr('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanMessage = message.trim();

    let hasErr = false;
    setFormErr('');
    setNameErr('');
    setEmailErr('');
    setPhoneErr('');
    setMessageErr('');

    if (cleanName.length < 2) {
      setNameErr('Please enter your full name.');
      hasErr = true;
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setEmailErr('Please enter a valid email address.');
      hasErr = true;
    }
    if (cleanPhone) {
      const pErr = validateLocalPhone(countryIso2, cleanPhone);
      if (pErr) {
        setPhoneErr(pErr);
        hasErr = true;
      }
    }
    if (cleanMessage.length < 5) {
      setMessageErr('Please enter your query (at least 5 characters).');
      hasErr = true;
    }

    if (hasErr) {
      setFormErr('Please check the highlighted fields before sending.');
      return;
    }

    const formattedFullPhone = cleanPhone
      ? formatInternationalPhone(countryIso2, cleanPhone)
      : '';
    const mailtoHref = buildMailtoHref(
      cleanName,
      cleanEmail,
      formattedFullPhone,
      topic,
      cleanMessage
    );
    if (!botGuard.canSubmit) {
      setFormErr('Please complete the human verification check before sending.');
      return;
    }

    setLastMailto(mailtoHref);
    setSubmitting(true);

    const emailJsParams = {
      name: cleanName,
      email: cleanEmail,
      phone: formattedFullPhone || 'Not provided',
      industry: 'Quick Query (Home Page)',
      service: topic,
      deliverable: 'Quick Query',
      launch_date: 'Not specified',
      budget: 'To be discussed',
      message: cleanMessage,
      time: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    };

    try {
      const backendPromise = fetch('/api/send-quick-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          countryCode: selectedCountry.dialCode,
          phone: cleanPhone,
          topic,
          message: cleanMessage,
          ...botGuard.getPayload(),
        }),
      });

      const emailjsPromise = send(
        CONTACT_EMAILJS_SERVICE_ID,
        CONTACT_EMAILJS_TEMPLATE_ID,
        emailJsParams
      ).catch(async () => {
        const proxyResp = await fetch('/api/emailjs/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: CONTACT_EMAILJS_SERVICE_ID,
            template_id: CONTACT_EMAILJS_TEMPLATE_ID,
            template_params: emailJsParams,
          }),
        });
        if (!proxyResp.ok) throw new Error('EmailJS proxy failed');
        return { ok: true };
      });

      const [backendRes, emailjsRes] = await Promise.allSettled([
        backendPromise,
        emailjsPromise,
      ]);

      let smtpSent = false;
      let csvSaved = false;

      if (backendRes.status === 'fulfilled') {
        const data = await backendRes.value.json().catch(() => ({}));
        if (backendRes.value.status === 403 || backendRes.value.status === 429) {
          setStatus('error');
          setFormErr(data?.error || 'Request blocked by bot protection. Please try again.');
          botGuard.reset();
          return;
        }
        if (backendRes.value.ok && data?.delivery === 'smtp_sent') {
          smtpSent = true;
        }
        if (data?.saved || data?.delivery === 'csv_saved_without_smtp' || data?.delivery === 'csv_saved') {
          csvSaved = true;
        }
      }

      const emailjsOk = emailjsRes.status === 'fulfilled';

      if (smtpSent || emailjsOk) {
        setStatus('sent');
        setStatusNote(
          `Your query has been sent to ${RECIPIENT_EMAIL}. Our team will reply within 24 hours.`
        );
        botGuard.reset();
      } else if (csvSaved) {
        setStatus('saved_only');
        setStatusNote(
          `Your query was saved, though automatic email delivery could not be completed. Use the link below to send it straight to ${RECIPIENT_EMAIL} from your email app.`
        );
      } else {
        setStatus('error');
        setFormErr(
          `We couldn't send your query automatically right now. Please use the email link below to reach ${RECIPIENT_EMAIL}.`
        );
      }
    } catch {
      setStatus('error');
      setFormErr(
        `Network error while sending your query. Please email us directly at ${RECIPIENT_EMAIL}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mvx-hero-3d-card mvx-tilt relative overflow-hidden rounded-2xl border border-slate-200/60 bg-white p-4 shadow-[0_24px_70px_rgba(15,23,42,0.10)] dark:border-slate-800/80 dark:bg-[#0c0c14] sm:p-5">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-[#582090]" />

      <div className="relative z-10 mb-3">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <h2 className="text-base sm:text-xl font-black tracking-tight text-slate-900 dark:text-white leading-tight flex items-center gap-1.5">
            <Mail size={18} className="text-purple-600 dark:text-purple-400 shrink-0" />
            Quick Query
          </h2>
          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-100/80 dark:bg-purple-950/60 text-[#582090] dark:text-[#d8b4fe] shrink-0">
            24h Reply
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
          Direct to{' '}
          <a
            href={`mailto:${RECIPIENT_EMAIL}`}
            className="font-bold text-[#582090] underline decoration-purple-300 underline-offset-2 hover:text-[#582090] dark:text-[#d8b4fe] dark:decoration-purple-500/50 dark:hover:text-purple-200"
          >
            {RECIPIENT_EMAIL}
          </a>
        </p>
      </div>

      {status === 'sent' ? (
        <div
          role="status"
          aria-live="polite"
          className="relative z-10 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/90 p-5 text-center dark:border-emerald-700/40 dark:bg-emerald-950/30"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-300">
            <CheckCircle2 size={26} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-emerald-900 dark:text-emerald-200">
              Query Sent Successfully
            </h3>
            <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">
              {statusNote}
            </p>
          </div>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-emerald-800 transition hover:bg-emerald-100/70 dark:border-emerald-600/50 dark:bg-slate-950 dark:text-emerald-200 dark:hover:bg-emerald-900/40 cursor-pointer"
          >
            <RefreshCw size={13} />
            Send Another Query
          </button>
        </div>
      ) : status === 'saved_only' ? (
        <div
          role="status"
          aria-live="polite"
          className="relative z-10 space-y-4 rounded-xl border border-amber-200 bg-amber-50/90 p-5 text-center dark:border-amber-700/40 dark:bg-amber-950/30"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-300">
            <AlertCircle size={26} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-amber-900 dark:text-amber-200">
              Query Saved
            </h3>
            <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
              {statusNote}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <a
              href={lastMailto}
              style={{
                backgroundColor: '#582090',
                color: '#ffffff',
              }}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider shadow-md hover:opacity-95"
            >
              <ExternalLink size={13} />
              Open Email App
            </a>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-amber-900 hover:bg-amber-100/70 dark:border-amber-600/50 dark:bg-slate-950 dark:text-amber-200 cursor-pointer"
            >
              New Query
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 relative z-10" noValidate aria-busy={submitting}>
          {/* Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="qq-name"
                className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-tight"
              >
                Your Name <span className="text-[#582090] dark:text-purple-400">*</span>
              </label>
              <input
                type="text"
                id="qq-name"
                value={name}
                autoComplete="name"
                placeholder="e.g. Rohan Sharma"
                onChange={(e) => {
                  setName(e.target.value);
                  setNameErr('');
                  setFormErr('');
                }}
                className="m-0 box-border w-full h-10 px-3 py-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm leading-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-[#582090]"
                required
              />
              {nameErr && <div className="text-[11px] leading-tight text-rose-600 dark:text-rose-400 font-semibold" style={{ textShadow: 'none' }} role="alert">{nameErr}</div>}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="qq-email"
                className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-tight"
              >
                Email Address <span className="text-[#582090] dark:text-purple-400">*</span>
              </label>
              <input
                type="email"
                id="qq-email"
                value={email}
                autoComplete="email"
                placeholder="you@company.com"
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailErr('');
                  setFormErr('');
                }}
                className="m-0 box-border w-full h-10 px-3 py-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm leading-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-[#582090]"
                required
              />
              {emailErr && <div className="text-[11px] leading-tight text-rose-600 dark:text-rose-400 font-semibold" style={{ textShadow: 'none' }} role="alert">{emailErr}</div>}
            </div>
          </div>

          {/* Phone (optional) */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="qq-phone"
              className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-tight"
            >
              Phone / WhatsApp <span className="text-slate-400 font-normal normal-case tracking-normal">(Optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <CountryCodeSelect
                value={countryIso2}
                onChange={handleCountryChange}
                ariaLabel="Country dial code"
                className="box-border h-10 w-[112px] shrink-0 px-2.5 rounded-lg border border-[rgba(124,58,237,0.18)] bg-white/92 text-slate-900 dark:border-slate-400/20 dark:bg-[#050813] dark:text-white"
              />
              <input
                type="tel"
                id="qq-phone"
                value={phone}
                autoComplete="tel-national"
                placeholder={phoneRule.placeholder}
                onChange={handlePhoneChange}
                className="m-0 box-border min-w-0 flex-1 h-10 px-3 py-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm leading-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-[#582090]"
              />
            </div>
            {phoneErr && <div className="text-[11px] leading-tight text-rose-600 dark:text-rose-400 font-semibold" style={{ textShadow: 'none' }} role="alert">{phoneErr}</div>}
          </div>

          {/* Topic */}
          <div className="flex flex-col gap-1">
            <label
              htmlFor="qq-topic"
              className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-tight"
            >
              Service / Topic
            </label>
            <div className="relative flex items-center justify-between gap-2 box-border w-full h-10 px-3 rounded-lg border border-[rgba(124,58,237,0.18)] bg-white/92 text-slate-900 dark:border-slate-400/20 dark:bg-[#050813] dark:text-white focus-within:ring-2 focus-within:ring-purple-500/40 focus-within:border-[#582090] transition-colors">
              <span className="truncate text-sm leading-normal pointer-events-none">
                {topic}
              </span>
              <ChevronDown
                size={15}
                className="shrink-0 text-slate-500 dark:text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="qq-topic"
                aria-label="Service / Topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-white text-slate-900 dark:bg-slate-950 dark:text-white"
              >
                {QUERY_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Message */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="qq-message"
                className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-tight"
              >
                Your Query <span className="text-[#582090] dark:text-purple-400">*</span>
              </label>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums leading-tight">
                {message.length}/2500
              </span>
            </div>
            <textarea
              id="qq-message"
              rows={2}
              maxLength={2500}
              value={message}
              placeholder="Ask about AI chatbots, workflow automation, website development, pricing, or timelines..."
              onChange={(e) => {
                setMessage(e.target.value);
                setMessageErr('');
                setFormErr('');
              }}
              className="m-0 box-border w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm leading-snug placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-y min-h-[78px] focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-[#582090]"
              required
            />
            {messageErr && <div className="text-[11px] leading-tight text-rose-600 dark:text-rose-400 font-semibold" style={{ textShadow: 'none' }} role="alert">{messageErr}</div>}
          </div>

          {formErr && (
            <div
              role="alert"
              style={{ textShadow: 'none' }}
              className="p-2 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 rounded-lg text-rose-600 dark:text-rose-400 text-xs font-semibold space-y-1"
            >
              <div className="text-rose-600 dark:text-rose-400">{formErr}</div>
              {status === 'error' && lastMailto && (
                <a
                  href={lastMailto}
                  className="inline-flex items-center gap-1 underline font-bold text-rose-600 dark:text-rose-400 hover:opacity-85"
                >
                  <ExternalLink size={12} />
                  Open pre-filled email to {RECIPIENT_EMAIL}
                </a>
              )}
            </div>
          )}

          <BotGuardField guard={botGuard} action="quick-query" compact />

          <button
            type="submit"
            disabled={submitting}
            style={{
              backgroundColor: '#582090',
              color: '#ffffff',
            }}
            className="mt-0.5 w-full h-10 inline-flex items-center justify-center gap-2 font-bold text-xs sm:text-sm uppercase tracking-wider rounded-xl hover:opacity-95 active:scale-[0.99] transition-all shadow-md disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Sending Query...
              </>
            ) : (
              <>
                <Send size={13} />
                Send Query
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
