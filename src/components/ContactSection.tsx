import React, { useState, useEffect, useMemo, useRef } from 'react';
import { SERVICES } from '../data';
import { Mail, Phone, MapPin, Globe, Send, MessageCircle, ArrowUpRight, CheckSquare, Sparkles, AlertCircle, Copy, Check, Loader2 } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { motion, AnimatePresence } from 'motion/react';
import { enhanceImageUrl, enhancedSrcSet } from '../utils/images';
import { init, send } from '@emailjs/browser';
import { CONTACT_EMAILJS_SERVICE_ID, CONTACT_EMAILJS_TEMPLATE_ID, CONTACT_EMAILJS_PUBLIC_KEY } from '../emailjsConfig';
import PageHero from './ui/PageHero';
import { cardFadeUp, cardViewport, useCardTransition } from '../utils/animations';
import MaVionixMap from './MaVionixMap';
import MaVionix3DMap from './MaVionix3DMap';
import { parsePriceAmount, getDiscountedStarterINR, formatLocalISODate } from '../utils/pricing';
import CountryCodeSelect from './ui/CountryCodeSelect';
import BotGuardField, { useBotGuard } from './ui/BotGuardField';
import {
  formatInternationalPhone,
  formatPhoneDigits,
  getCountryByIso2,
  getPhoneRule,
  sanitizeAndFormatPhoneInput,
  toWhatsAppDigits,
  validateLocalPhone,
} from '../utils/locationPhone';

interface ContactSectionProps {
  bookingPreset: {
    mainService: string;
    subService: string;
    preferredDate: string;
    budget: string;
    notes?: string;
  } | null;
  onClearPreset: () => void;
}

export default function ContactSection({ bookingPreset, onClearPreset }: ContactSectionProps) {
  const cardTransition = useCardTransition();
  const botGuard = useBotGuard();
  const { selectedCurrency, detectedCountryIso2, convertAmount, formatAmount, translatePriceText } = useCurrency();
  const hasManualCountryRef = useRef(false);
  // Input fields state
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userCountryIso2, setUserCountryIso2] = useState<string>(() => detectedCountryIso2 || 'in');
  const [userPhone, setUserPhone] = useState('');
  const selectedPhoneCountry = getCountryByIso2(userCountryIso2);
  const selectedPhoneRule = getPhoneRule(selectedPhoneCountry.iso2);
  const userCountryCode = selectedPhoneCountry.dialCode;

  // Keep country code synced with visitor location until manually changed
  useEffect(() => {
    if (!hasManualCountryRef.current && detectedCountryIso2) {
      setUserCountryIso2((prev) => {
        if (prev === detectedCountryIso2) return prev;
        setUserPhone((curr) => (curr ? formatPhoneDigits(detectedCountryIso2, curr) : ''));
        return detectedCountryIso2;
      });
    }
  }, [detectedCountryIso2]);
  const [userIndustry, setUserIndustry] = useState('');
  const [mainService, setMainService] = useState('');
  const [subServicesList, setSubServicesList] = useState<string[]>([]);
  const [subService, setSubService] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [budget, setBudget] = useState('');
  const [userMessage, setUserMessage] = useState('');
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  const handleCopyContact = async (value: string, field: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const scrollToForm = () => {
    const el = document.getElementById('contact-form');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      document.getElementById('userName')?.focus({ preventScroll: true });
    }, 350);
  };

  // Form visual state
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [budgetAdvice, setBudgetAdvice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submissionMode, setSubmissionMode] = useState<'sent' | 'saved' | 'draft'>('draft');
  const [successCountdown, setSuccessCountdown] = useState(10);

  // Inline errors state
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    init(CONTACT_EMAILJS_PUBLIC_KEY);
  }, []);

  // Parse preset parameters if present on mount/update and bring form into view
  useEffect(() => {
    if (!bookingPreset) return;

    setMainService(bookingPreset.mainService || '');
    // populate list
    const cat = SERVICES.find(c => c.label === bookingPreset.mainService);
    if (cat) {
      setSubServicesList(cat.subs.map(s => s.label));
    } else {
      setSubServicesList([]);
    }
    setSubService(bookingPreset.subService || '');
    setPreferredDate(bookingPreset.preferredDate || '');
    setBudget(bookingPreset.budget || '');
    if (bookingPreset.notes) {
      setUserMessage(bookingPreset.notes);
    }

    // Wait until route transition & top scroll settle, then show the pre-filled form
    const timerId = window.setTimeout(() => {
      document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 280);
    return () => window.clearTimeout(timerId);
  }, [bookingPreset]);

  // Update budget advice based on subservice selection
  useEffect(() => {
    if (!subService || !budget) {
      setBudgetAdvice('');
      return;
    }

    const catObj = SERVICES.find(c => c.label === mainService);
    const subObj = catObj?.subs.find(s => s.label === subService);

    if (subObj) {
      const basicStr = subObj.pricing.basic;
      const basicPrice = parsePriceAmount(basicStr) ?? 10000;
      const promoPrice = getDiscountedStarterINR(basicStr) ?? basicPrice * 0.75;

      const userNum = Number(budget);
      const convertedBasicPrice = convertAmount(basicPrice);
      const promoStr = basicPrice < 10 && selectedCurrency.code === 'INR'
        ? `${selectedCurrency.symbol}${promoPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : formatAmount(promoPrice, true);
      if (Number.isFinite(userNum) && userNum > 0) {
        if (userNum < convertedBasicPrice * 0.5) {
          setBudgetAdvice(`Alert: Standard starting package estimate for '${subService}' is ${translatePriceText(basicStr)}. Your target budget might be too low to implement this deliverable completely.`);
        } else if (userNum < convertedBasicPrice * 0.75) {
          setBudgetAdvice(`Guidance: Our promotional 25% discounted price for ${subService} is around ${promoStr}. This aligns nicely!`);
        } else {
          setBudgetAdvice(`Guidance: Excellent coverage. This budget allows ample scope to integrate standard core revisions and add-ons.`);
        }
      } else {
        setBudgetAdvice('');
      }
    } else {
      setBudgetAdvice('');
    }
  }, [subService, budget, mainService, selectedCurrency.code]);

  const handleMainServiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value;
    setMainService(selected);
    setSubService('');
    setBudgetAdvice('');

    const cat = SERVICES.find(c => c.label === selected);
    if (cat) {
      setSubServicesList(cat.subs.map(s => s.label));
    } else {
      setSubServicesList([]);
    }
  };

  useEffect(() => {
    if (!submitSuccess) return;

    const timerId = window.setTimeout(() => {
      if (successCountdown <= 1) {
        handleResetForm();
        return;
      }

      setSuccessCountdown(successCountdown - 1);
    }, 1000);

    return () => window.clearTimeout(timerId);
  }, [submitSuccess, successCountdown]);

const ABUSIVE_WORDS = [
  'fuck', 'shit', 'asshole', 'bitch', 'bastard', 'cunt', 'dick', 'pussy', 'idiot', 'stupid', 'dumbass', 'retard', 'scam', 'spam', 'fraud', 'cheat', 'abuse', 'bullshit', 'motherfucker', 'cocksucker'
];

const containsAbusiveContent = (text: string): { found: boolean; word: string } => {
  const normalized = text.toLowerCase();
  for (const word of ABUSIVE_WORDS) {
    const rx = new RegExp(`\\b${word}\\b`, 'i');
    if (rx.test(normalized)) {
      return { found: true, word };
    }
  }
  return { found: false, word: '' };
};

  const validateForm = () => {
    const tempErrors: { [key: string]: string } = {};

    // 1. Name validation
    const nameTrim = userName.trim();
    if (nameTrim.length < 2) {
      tempErrors.name = 'Full name must be at least 2 characters';
    } else if (nameTrim.length > 70) {
      tempErrors.name = 'Full name cannot exceed 70 characters';
    } else {
      const abuseCheck = containsAbusiveContent(nameTrim);
      if (abuseCheck.found) {
        tempErrors.name = 'Name contains inappropriate words';
      }
    }

    // 2. Email validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(userEmail.trim())) {
      tempErrors.email = 'Specify a valid professional email address';
    } else if (userEmail.trim().length > 100) {
      tempErrors.email = 'Email address is too long';
    } else {
      const abuseCheck = containsAbusiveContent(userEmail.trim());
      if (abuseCheck.found) {
        tempErrors.email = 'Email contains inappropriate words';
      }
    }

    // 3. Country code + phone verification (country-aware formatting & length)
    if (!userCountryIso2) {
      tempErrors.countryCode = 'Select your country code';
    }

    const phoneValidationError = validateLocalPhone(selectedPhoneCountry.iso2, userPhone);
    if (phoneValidationError) {
      tempErrors.phone = phoneValidationError;
    }

    if (!userIndustry) {
      tempErrors.industry = 'Please select your target business industry';
    }

    if (!mainService) {
      tempErrors.mainService = 'Select a main capability';
    }

    if (!subService) {
      tempErrors.subService = 'Choose a specific deliverable';
    }

    // 4. Date validation: Launch date cannot be in the past (local calendar date)
    if (!preferredDate) {
      tempErrors.date = 'Select your ideal week of launching';
    } else if (preferredDate < formatLocalISODate()) {
      tempErrors.date = 'Launch date cannot be in the past';
    }

    // 5. Budget validation (respect starter/unit promotional offers)
    const catObj = SERVICES.find(c => c.label === mainService);
    const subObj = catObj?.subs.find(s => s.label === subService);
    const promoPriceINR = subObj ? getDiscountedStarterINR(subObj.pricing.basic) : null;
    const minBudgetINR = promoPriceINR !== null ? Math.min(2000, promoPriceINR) : 2000;
    const rate = convertAmount(1) || 1;
    const budgetNum = Number(budget);
    const budgetInINR = budgetNum / rate;
    if (!budget || !Number.isFinite(budgetNum) || budgetNum <= 0 || budgetInINR < minBudgetINR * 0.85) {
      const minDisplay = promoPriceINR !== null && promoPriceINR < 10 && selectedCurrency.code === 'INR'
        ? `${selectedCurrency.symbol}${minBudgetINR.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : formatAmount(minBudgetINR, true);
      tempErrors.budget = `Specify an expected budget of at least ${minDisplay}`;
    } else if (budgetNum > 100000000) {
      tempErrors.budget = 'Please enter a realistic commercial budget limit';
    }

    // 6. Message / Brief validation & abuse check
    const msgTrim = userMessage.trim();
    if (msgTrim.length < 20) {
      tempErrors.message = 'Please specify brief details of your request (at least 20 characters)';
    } else if (msgTrim.length > 2000) {
      tempErrors.message = 'Requirements description cannot exceed 2000 characters';
    } else {
      const abuseCheck = containsAbusiveContent(msgTrim);
      if (abuseCheck.found) {
        tempErrors.message = 'Inappropriate language detected. Please write a professional business brief.';
      }
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      setSubmitError('Please complete the highlighted fields before generating your proposal.');
      return;
    }

    if (!botGuard.canSubmit) {
      setSubmitError('Please complete the human verification check before submitting your inquiry.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    setSubmitSuccess(false);

    const formattedLocalPhone = formatPhoneDigits(selectedPhoneCountry.iso2, userPhone);
    const formattedFullPhone = formatInternationalPhone(selectedPhoneCountry.iso2, userPhone);

    const payload = {
      userName,
      userEmail,
      userCountryCode,
      userPhone: formattedLocalPhone,
      userIndustry,
      mainService,
      subService,
      preferredDate,
      budget,
      userMessage,
      currencyCode: selectedCurrency.code,
      ...botGuard.getPayload(),
    };

    const emailJsParams = {
      name: userName,
      email: userEmail,
      phone: formattedFullPhone || `${userCountryCode} ${userPhone}`.trim(),
      industry: userIndustry,
      service: mainService,
      deliverable: subService,
      launch_date: preferredDate,
      budget: `${selectedCurrency.code} ${budget}`,
      message: userMessage,
      time: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    };

    try {
      // Submit to backend and attempt client-side EmailJS send. If client send fails, try server proxy.
      const backendPromise = fetch('/api/send-contact-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let emailjsPromise = send(CONTACT_EMAILJS_SERVICE_ID, CONTACT_EMAILJS_TEMPLATE_ID, emailJsParams).catch(async (err) => {
        console.error('EmailJS client send failed, invoking server proxy', err);
        // Fallback to server-side EmailJS proxy if configured
        try {
          const resp = await fetch('/api/emailjs/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ service_id: CONTACT_EMAILJS_SERVICE_ID, template_id: CONTACT_EMAILJS_TEMPLATE_ID, template_params: emailJsParams }),
          });
          if (!resp.ok) throw new Error('Server EmailJS proxy failed');
          return { ok: true };
        } catch (proxyErr) {
          throw proxyErr;
        }
      });

      const [backendResult, emailjsResult] = await Promise.allSettled([backendPromise, emailjsPromise]);

      let backendOk = false;
      let emailjsOk = false;
      let backendMessage = '';
      let emailjsMessage = '';

      if (backendResult.status === 'fulfilled') {
        const response = backendResult.value;
        const data = await response.json().catch(() => ({}));
        if (response.status === 403 || response.status === 429) {
          setSubmitError(data?.error || 'Request blocked by bot protection. Please try again.');
          botGuard.reset();
          return;
        }
        if (response.ok) {
          backendOk = true;
          backendMessage = data.message || 'Backend delivery succeeded.';
          setSubmissionMode(data.delivery === 'smtp_sent' ? 'sent' : 'saved');
          botGuard.reset();
        } else {
          backendMessage = data.error || 'Backend delivery failed.';
        }
      } else {
        backendMessage = backendResult.reason?.message || String(backendResult.reason);
      }

      if (emailjsResult.status === 'fulfilled') {
        emailjsOk = true;
        emailjsMessage = 'EmailJS delivery succeeded.';
      } else {
        emailjsMessage = emailjsResult.reason?.text || emailjsResult.reason?.message || String(emailjsResult.reason);
      }

      if (!backendOk && !emailjsOk) {
        throw new Error(`EmailJS error: ${emailjsMessage} | Backend error: ${backendMessage}`);
      }

      const combinedMessage = [backendOk ? backendMessage : null, emailjsOk ? emailjsMessage : null]
        .filter(Boolean)
        .join(' | ');

      setSuccessCountdown(10);
      setSubmitSuccess(true);
      if (!backendOk) {
        setSubmissionMode('saved');
        setSubmitError(`Backend submission failed, but EmailJS worked. ${backendMessage}`);
      } else if (!emailjsOk) {
        setSubmissionMode('sent');
        setSubmitError(`EmailJS submission failed, but backend delivery worked. ${emailjsMessage}`);
      } else {
        setSubmissionMode('sent');
      }

      if (combinedMessage) {
        console.info('Contact submission results:', combinedMessage);
      }
    } catch (error: any) {
      console.error('Form submission error:', error);
      setSubmitError(error?.message || 'Could not submit the form. Please try again or contact us directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Compile pre-filled template payloads
  const getMailtoLink = () => {
    const subject = encodeURIComponent(`Project Inquiry: ${subService} - MaVionix India Private Limited`);
      const fullPhone = formatInternationalPhone(selectedPhoneCountry.iso2, userPhone) || `${userCountryCode} ${userPhone}`.trim();
      const body = encodeURIComponent(
        `Hello MaVionix India Private Limited Technical Team,\n\n` +
        `My Name: ${userName}\n` +
        `My Email: ${userEmail}\n` +
        `Phone: ${fullPhone}\n` +
        `Target Industry: ${userIndustry}\n` +
        `Selected Service: ${mainService} -> ${subService}\n` +
        `Estimated Launch: ${preferredDate}\n` +
        `Expected Budget: ${selectedCurrency.code} ${budget}\n\n` +
        `Description:\n${userMessage}\n\n` +
        `Please review my request guidelines and draft a customized milestone proposal. Thanks!`
      );
      return `mailto:contactmavionix@gmail.com?subject=${subject}&body=${body}`;
    };

    const getWhatsAppLink = () => {
      const fullNumber = toWhatsAppDigits(selectedPhoneCountry.iso2, userPhone);
      const formattedFullPhone = formatInternationalPhone(selectedPhoneCountry.iso2, userPhone) || `${userCountryCode} ${userPhone}`.trim();
      const text = encodeURIComponent(
        `*MaVionix India Private Limited Project Request Brief*\n` +
        `----------------------------------\n` +
        `*Name:* ${userName}\n` +
        `*Email:* ${userEmail}\n` +
        `*Phone:* ${formattedFullPhone}\n` +
        `*Industry:* ${userIndustry}\n` +
        `*Service:* ${mainService} -> ${subService}\n` +
        `*Timeline:* Launch by ${preferredDate}\n` +
        `*Budget Limit:* ${selectedCurrency.code} ${budget}\n\n` +
        `*Aims:* ${userMessage}`
      );
      return `https://wa.me/${fullNumber}?text=${text}`;
    };

  const handleResetForm = () => {
    setUserName('');
    setUserEmail('');
    hasManualCountryRef.current = false;
    setUserCountryIso2(detectedCountryIso2 || 'in');
    setUserPhone('');
    setUserIndustry('');
    setMainService('');
    setSubService('');
    setSubServicesList([]);
    setPreferredDate('');
    setBudget('');
    setUserMessage('');
    setErrors({});
    setSubmitSuccess(false);
    setBudgetAdvice('');
    setSubmitError('');
    setSubmissionMode('draft');
    setSuccessCountdown(10);
    onClearPreset();
  };

  const industries = ["E-commerce", "Healthcare", "EdTech", "Real Estate", "B2B Services", "Other"];

  const industryOptions = useMemo(() => (
    industries.map(ind => (
      <option key={ind} value={ind}>{ind}</option>
    ))
  ), []);

  const mainServiceOptions = useMemo(() => (
    SERVICES.map(c => (
      <option key={c.label} value={c.label}>{c.label}</option>
    ))
  ), []);

  const subServiceOptions = useMemo(() => (
    subServicesList.map(s => (
      <option key={s} value={s}>{s}</option>
    ))
  ), [subServicesList]);

  const labelClass = (field: string) =>
    `text-[10px] font-bold uppercase tracking-widest block transition-colors ${
      errors[field]
        ? 'text-red-600 dark:text-red-400'
        : 'text-slate-700 dark:text-slate-300'
    }`;

  const requiredClass = (field: string) =>
    errors[field] ? 'text-red-600 dark:text-red-400' : 'text-blue-600';

  const fieldClass = (field: string, extra = '') =>
    `${extra} border text-xs sm:text-sm rounded-sm focus:outline-none transition-colors ${
      errors[field]
        ? 'border-red-500 bg-red-50/70 text-red-700 placeholder-red-300 focus:border-red-600 focus:ring-2 focus:ring-red-500/15 dark:border-red-500/70 dark:bg-red-950/25 dark:text-red-100 dark:placeholder-red-300/60'
        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:border-blue-500'
    }`;

  const phoneHasError = Boolean(errors.countryCode || errors.phone);
  const phoneFieldClass = (extra = '') =>
    `${extra} border text-xs sm:text-sm rounded-sm focus:outline-none transition-colors ${
      phoneHasError
        ? 'border-red-500 bg-red-50/70 text-red-700 placeholder-red-300 focus:border-red-600 focus:ring-2 focus:ring-red-500/15 dark:border-red-500/70 dark:bg-red-950/25 dark:text-red-100 dark:placeholder-red-300/60'
        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:border-blue-500'
    }`;

  return (
    <div className="w-full relative pt-4 pb-12 bg-white dark:bg-[#07070f]">
      
      {/* Background radial soft grid pattern */}
      <div className="absolute inset-0 opacity-[0.015] pointer-events-none bg-size-[24px_24px]"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        
        
        {/* 1. INTRO SPLASH */}
        <PageHero
        
svg=   {<Sparkles size={14} className="text-[#582090] dark:text-[#d8b4fe]" />}
          badge="Let's Coordinate"
          title={
            <>
              Consult With Our <span className="text-gradient-royal">Engineering</span>{' '}
              <span className="text-slate-950 dark:text-white">Team</span> and{' '}
              <span className="text-gradient-lead">Plan</span>
              
            </>
          }
          description="Reach our engineering team directly via WhatsApp, phone, or the short project brief below — we reply within 24 hours."
          actions={
            <div className="mt-4 flex flex-wrap min-[360px]:flex-nowrap sm:flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-3 w-full max-w-full">
              <button
                type="button"
                onClick={scrollToForm}
                style={{ backgroundColor: '#582090', color: '#ffffff' }}
                className="inline-flex items-center justify-center gap-1 sm:gap-2 whitespace-nowrap rounded-full px-2.5 py-2 sm:px-5 sm:py-3 text-[10.5px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider shadow-lg transition hover:-translate-y-0.5 hover:opacity-95 cursor-pointer shrink-0"
              >
                <Send size={12} className="shrink-0 sm:w-[14px] sm:h-[14px]" />
                <span className="sm:hidden">Project Form</span>
                <span className="hidden sm:inline">Start Project Form</span>
              </button>
              <a
                href="https://wa.me/917065132579?text=Hi%20MaVionix%2C%20I%27d%20like%20to%20discuss%20an%20AI%20or%20Website%20project."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 sm:gap-2 whitespace-nowrap rounded-full border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-2 sm:px-5 sm:py-3 text-[10.5px] sm:text-xs font-black uppercase tracking-wide sm:tracking-wider text-emerald-700 dark:text-emerald-300 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 shrink-0"
              >
                <MessageCircle size={13} className="shrink-0 sm:w-[15px] sm:h-[15px]" />
                <span className="sm:hidden">WhatsApp</span>
                <span className="hidden sm:inline">WhatsApp Direct</span>
              </a>
              <a
                href="tel:+917065132579"
                className="inline-flex items-center justify-center gap-1 sm:gap-2 whitespace-nowrap rounded-full border border-purple-200 bg-white dark:border-purple-400/35 dark:bg-slate-950/90 px-2.5 py-2 sm:px-5 sm:py-3 text-[10.5px] sm:text-xs font-black uppercase tracking-tight sm:tracking-wider text-[#582090] dark:text-[#d8b4fe] shadow-sm transition hover:-translate-y-0.5 hover:border-[#582090] shrink-0"
              >
                <Phone size={12} className="shrink-0 sm:w-[14px] sm:h-[14px]" />
                <span>+91 70651-32579</span>
              </a>
            </div>
          }
          className="border-b-0 pb-2"
        />

        {/* 2. LAYOUT GRID */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start opacity-100">
          
          {/* LEFT COLUMN: CONTACT DETAILS PANEL (LG: COL-SPAN-4) */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="order-2 lg:order-1 lg:col-span-4 lg:sticky lg:top-24 self-start space-y-6"
          >
            <span className="sr-only">Headquarters contact coordinates</span>

            {/* Real-Person Engineering Desk Card (theme-matched pure logo palette) */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#2c2044] dark:bg-[#181028]">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces,top&w=800&h=520&q=85"
                alt="MaVionix India Private Limited solutions specialist ready to discuss your project"
                className="aspect-[16/10] w-full object-cover object-top"
                loading="lazy"
                decoding="async"
              />
              <div className="p-3.5 border-t border-slate-200 dark:border-[#2c2044]">
                <p className="text-xs font-black text-slate-950 dark:text-white">
                  Direct Engineering Desk
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-[#b8b8b8]">
                  Speak directly with our AI Solutions &amp; Web team — no sales queues.
                </p>
              </div>
            </div>

            {/* Flat Unboxed Contact Channels & SLA (keeps right Contact Form as the focal card) */}
            <div className="divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
              <div className="py-4 space-y-1">
                <h3 className="text-[11px] font-bold text-[#582090] dark:text-[#d8b4fe] uppercase tracking-widest">
                  Direct Contact Channels
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Reach our team directly — responses under 24 hours.
                </p>
              </div>

              {/* Email Block */}
              <div className="flex gap-3.5 items-start py-4 text-xs sm:text-sm">
                <Mail size={16} className="text-[#582090] dark:text-[#d8b4fe] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <h4 className="text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider mb-0.5">Email Desk</h4>
                  <div className="flex items-center gap-2">
                    <a href="mailto:contactmavionix@gmail.com" className="text-slate-900 dark:text-slate-100 font-bold hover:text-[#582090] dark:hover:text-purple-300 transition-colors truncate">
                      contactmavionix@gmail.com
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyContact('contactmavionix@gmail.com', 'email')}
                      aria-label="Copy email address"
                      className="shrink-0 p-1 rounded-md text-slate-400 hover:text-[#401070] dark:hover:text-[#e9d5ff] transition cursor-pointer"
                    >
                      {copiedField === 'email' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Website Block */}
              <div className="flex gap-3.5 items-start py-4 text-xs sm:text-sm">
                <Globe size={16} className="text-[#582090] dark:text-[#d8b4fe] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider mb-0.5">Official Website</h4>
                  <a href="https://www.mavionix.in" target="_blank" rel="noopener noreferrer" className="text-slate-900 dark:text-slate-100 font-bold hover:text-[#582090] dark:hover:text-purple-300 transition-colors">
                    www.mavionix.in
                  </a>
                </div>
              </div>

              {/* Phone Block */}
              <div className="flex gap-3.5 items-start py-4 text-xs sm:text-sm">
                <Phone size={16} className="text-[#582090] dark:text-[#d8b4fe] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <h4 className="text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider mb-0.5">Call / WhatsApp Desk</h4>
                  <div className="flex items-center gap-2">
                    <a href="tel:+917065132579" className="text-slate-900 dark:text-slate-100 font-bold hover:text-[#582090] dark:hover:text-purple-300 transition-colors">
                      +91 70651-32579
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyContact('+91 70651-32579', 'phone')}
                      aria-label="Copy phone number"
                      className="shrink-0 p-1 rounded-md text-slate-400 hover:text-[#401070] dark:hover:text-[#e9d5ff] transition cursor-pointer"
                    >
                      {copiedField === 'phone' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Mon - Sat, 10 AM to 7 PM IST</p>
                </div>
              </div>

              {/* Office Location Block */}
              <div className="flex gap-3.5 items-start py-4 text-xs sm:text-sm">
                <MapPin size={16} className="text-[#582090] dark:text-[#d8b4fe] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider mb-0.5">Office Coordinates</h4>
                  <span className="text-slate-900 dark:text-slate-100 font-bold">
                    HQ: Rohini, Delhi - 110085
                    <br />
                    Office: Modinagar, Ghaziabad - 201204
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Delhi NCR operations across Delhi and Uttar Pradesh</p>
                </div>
              </div>

              {/* SLA Standard (flat list, no second stacked card) */}
              <div className="py-4 space-y-2">
                <h4 className="font-bold text-[11px] tracking-wider uppercase flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Sparkles size={14} className="text-purple-600 dark:text-[#d8b4fe]" />
                  The MaVionix India Private Limited SLA Standard
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-purple-600 dark:text-[#d8b4fe] font-bold" aria-hidden="true">&bull;</span>
                    <span>Detailed scope estimation in 24 hours</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-purple-600 dark:text-[#d8b4fe] font-bold" aria-hidden="true">&bull;</span>
                    <span>Clear, modular codebase delivery (TypeScript)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-purple-600 dark:text-[#d8b4fe] font-bold" aria-hidden="true">&bull;</span>
                    <span>Strict Indian business laws MSME compliant</span>
                  </li>
                </ul>
              </div>
            </div>

          
          </motion.div>

          {/* RIGHT COLUMN: PROJECT REQUEST FORM / SUCCESS BANNER (LG: COL-SPAN-8) */}
          <motion.div
            id="contact-form"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="order-1 lg:order-2 lg:col-span-8 scroll-mt-24"
          >
            <span className="sr-only">Interactive form block</span>
            
            {submitSuccess ? (
              /* CLEAN SUCCESS BOARD */
              <div className="bg-white dark:bg-[#0c0c14] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-[3.5px] bg-[#582090] z-10" />

                <div className="space-y-6 text-center sm:text-left">
                  <div className="w-12 h-12 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/70 dark:border-[#582090]/30 flex items-center justify-center text-[#582090] dark:text-[#d8b4fe] mx-auto sm:mx-0">
                    <CheckSquare size={24} />
                  </div>

                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-tight">
                      Inquiry Received
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                      Thanks, <strong>{userName}</strong>. Our engineering team will follow up within <strong>24 hours</strong> via email or WhatsApp.
                    </p>
                    <div className="mt-4 inline-flex items-center justify-center gap-3 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-[#582090] dark:border-[#582090]/30 dark:bg-purple-950/35 dark:text-[#d8b4fe]">
                      <span className="text-xl font-black font-mono leading-none">{successCountdown}</span>
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        sec before form resets
                      </span>
                    </div>
                  </div>

                  {/* Summary row cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-950/60 p-5 rounded-xl border border-slate-200/60 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 text-left">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Contact</p>
                      <p className="font-bold text-slate-900 dark:text-white mt-1 break-words">{userName} &middot; {userEmail}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Phone / WhatsApp</p>
                      <p className="font-bold text-slate-900 dark:text-white mt-1">{formatInternationalPhone(selectedPhoneCountry.iso2, userPhone) || `${userCountryCode} ${userPhone}`}</p>
                    </div>
                    <div className="sm:col-span-2 border-t border-slate-200/60 dark:border-slate-800 pt-3">
                      <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Selected Scope</p>
                      <p className="font-bold text-[#582090] dark:text-[#d8b4fe] mt-1">{mainService} &rarr; {subService}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Target Launch</p>
                      <p className="font-bold text-slate-900 dark:text-white mt-1">{preferredDate}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Budget</p>
                      <p className="font-bold text-slate-900 dark:text-white mt-1">{selectedCurrency.symbol} {parseInt(budget, 10).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* High action channel routing */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href={getWhatsAppLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-3 px-5 rounded-xl bg-[#1ebe5d] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95"
                      aria-label="Contact MaVionix India Private Limited on WhatsApp for urgent matters"
                    >
                      <MessageCircle size={16} />
                      WhatsApp (Urgent)
                    </a>

                    <a
                      href={getMailtoLink()}
                      className="flex-1 py-3 px-5 rounded-xl bg-slate-950 dark:bg-[#6d28d9] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95"
                      aria-label="Email MaVionix India Private Limited with additional information"
                    >
                      <Send size={15} />
                      Email Support
                    </a>
                  </div>

                  <div className="bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/70 dark:border-[#582090]/25 rounded-xl p-4 text-center">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {submissionMode === 'sent' ? (
                        <>Confirmation sent to <strong>{userEmail}</strong>. Check your inbox and spam folder.</>
                      ) : submissionMode === 'saved' ? (
                        <>Your inquiry is saved securely. Our team will reach out shortly.</>
                      ) : (
                        <>Your details are preserved here — use WhatsApp or Email above to send immediately.</>
                      )}
                    </p>
                  </div>

                  <div className="text-center">
                    <button
                      onClick={handleResetForm}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:underline font-black uppercase tracking-wider text-[11px] cursor-pointer"
                    >
                      &larr; Submit Another Project Inquiry
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* CORE FORMS BLOCK */
              <form onSubmit={handleFormSubmit} className="bg-white dark:bg-[#0c0c14] border border-slate-200/50 dark:border-slate-900 p-5 sm:p-8 rounded-2xl shadow-sm space-y-6" noValidate>
                {/* Clean form heading */}
                <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
                  <h2 className="text-lg sm:text-xl font-black tracking-tight text-slate-950 dark:text-white uppercase">
                    Tell Us About Your Project
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Takes under 60 seconds &middot; Receive a concrete technical scope within 24 hours.
                  </p>
                </div>

                {/* Error message alert */}
                {submitError && (
                  <div className="p-3.5 bg-red-50/70 dark:bg-red-950/30 border border-red-500/25 rounded-xl text-red-600 dark:text-red-300 text-xs font-bold flex items-center gap-2" role="alert">
                    <AlertCircle size={16} className="shrink-0 text-red-500" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Visual indicator alert if preset was loaded */}
                {bookingPreset && (
                  <div className="p-3.5 bg-purple-50/70 dark:bg-purple-950/30 border border-purple-400/30 rounded-xl text-[#582090] dark:text-[#d8b4fe] text-xs font-bold flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <Sparkles size={14} className="shrink-0 text-purple-600 dark:text-[#d8b4fe]" />
                      Project details pre-filled from your selection.
                    </span>
                    <button onClick={handleResetForm} className="text-[11px] uppercase text-red-500 font-black hover:underline cursor-pointer" type="button">
                      Clear
                    </button>
                  </div>
                )}

                {/* Group 1: Your Details */}
                <div className="space-y-4">
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#582090] dark:text-[#d8b4fe]">
                    1. Your Details
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Name field */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="userName" className={labelClass('name')}>
                        Full Name <span className={requiredClass('name')}>*</span>
                      </label>
                      <input
                        type="text"
                        id="userName"
                        required
                        maxLength={70}
                        placeholder="e.g. Aman Kohli"
                        value={userName}
                        onChange={(e) => {
                          setUserName(e.target.value);
                          if (errors.name) setErrors(prev => ({ ...prev, name: '' }));
                        }}
                        className={fieldClass('name', 'w-full h-11 px-3.5 py-2 rounded-xl')}
                      />
                      {errors.name && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.name}</p>}
                    </div>

                    {/* Email field */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="userEmail" className={labelClass('email')}>
                        Email Address <span className={requiredClass('email')}>*</span>
                      </label>
                      <input
                        type="email"
                        id="userEmail"
                        required
                        maxLength={100}
                        placeholder="e.g. you@company.com"
                        value={userEmail}
                        onChange={(e) => {
                          setUserEmail(e.target.value);
                          if (errors.email) setErrors(prev => ({ ...prev, email: '' }));
                        }}
                        className={fieldClass('email', 'w-full h-11 px-3.5 py-2 rounded-xl')}
                      />
                      {errors.email && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.email}</p>}
                    </div>

                    {/* Phone field */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="userPhone" className={phoneHasError ? labelClass(errors.countryCode ? 'countryCode' : 'phone') : labelClass('phone')}>
                        Phone / WhatsApp <span className={phoneHasError ? 'text-red-600 dark:text-red-400' : 'text-purple-600 dark:text-[#d8b4fe]'}>*</span>
                      </label>
                      <div className="grid grid-cols-[110px_1fr] gap-2">
                        <CountryCodeSelect
                          id="userCountryCode"
                          value={selectedPhoneCountry.iso2}
                          onChange={(iso2) => {
                            hasManualCountryRef.current = true;
                            setUserCountryIso2(iso2);
                            setUserPhone((curr) => (curr ? formatPhoneDigits(iso2, curr) : ''));
                            if (errors.countryCode || errors.phone) {
                              setErrors((prev) => ({ ...prev, countryCode: '', phone: '' }));
                            }
                          }}
                          className={phoneFieldClass('h-11 px-2.5 rounded-xl')}
                          ariaLabel="Country code"
                        />
                        <input
                          type="tel"
                          id="userPhone"
                          required
                          inputMode="tel"
                          autoComplete="tel-national"
                          placeholder={selectedPhoneRule.placeholder}
                          value={userPhone}
                          onChange={(e) => {
                            setUserPhone(sanitizeAndFormatPhoneInput(selectedPhoneCountry.iso2, e.target.value));
                            if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                          }}
                          className={phoneFieldClass('w-full h-11 px-3.5 py-2 rounded-xl min-w-0 tabular-nums')}
                        />
                      </div>
                      {(errors.countryCode || errors.phone) && (
                        <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">
                          {errors.countryCode || errors.phone}
                        </p>
                      )}
                    </div>

                    {/* Target business industry */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="userIndustry" className={labelClass('industry')}>
                        Business Industry <span className={requiredClass('industry')}>*</span>
                      </label>
                      <select
                        id="userIndustry"
                        required
                        value={userIndustry}
                        onChange={(e) => {
                          setUserIndustry(e.target.value);
                          if (errors.industry) setErrors(prev => ({ ...prev, industry: '' }));
                        }}
                        className={fieldClass('industry', 'w-full h-11 px-3.5 py-2 rounded-xl')}
                      >
                        <option value="" disabled>Select Industry</option>
                        {industryOptions}
                      </select>
                      {errors.industry && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.industry}</p>}
                    </div>
                  </div>
                </div>

                {/* Group 2: Project Scope */}
                <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#582090] dark:text-[#d8b4fe]">
                    2. Project Scope
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Select main service capability */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="mainService" className={labelClass('mainService')}>
                        Service Category <span className={requiredClass('mainService')}>*</span>
                      </label>
                      <select
                        id="mainService"
                        required
                        value={mainService}
                        onChange={handleMainServiceChange}
                        className={fieldClass('mainService', 'w-full h-11 px-3.5 py-2 rounded-xl')}
                      >
                        <option value="" disabled>Select AI Solutions or Web Dev</option>
                        {mainServiceOptions}
                        {mainService && !SERVICES.some(c => c.label === mainService) && (
                          <option key={mainService} value={mainService}>{mainService}</option>
                        )}
                      </select>
                      {errors.mainService && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.mainService}</p>}
                    </div>

                    {/* Target Deliverables subservice */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="subService" className={labelClass('subService')}>
                        Specific Deliverable <span className={requiredClass('subService')}>*</span>
                      </label>
                      <select
                        id="subService"
                        required
                        value={subService}
                        onChange={(e) => {
                          setSubService(e.target.value);
                          if (errors.subService) setErrors(prev => ({ ...prev, subService: '' }));
                        }}
                        disabled={subServicesList.length === 0 && !subService}
                        className={fieldClass('subService', 'w-full h-11 px-3.5 py-2 rounded-xl disabled:opacity-60')}
                      >
                        <option value="" disabled>Choose Deliverable</option>
                        {subServiceOptions}
                        {subService && !subServicesList.includes(subService) && (
                          <option key={subService} value={subService}>{subService}</option>
                        )}
                      </select>
                      {errors.subService && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.subService}</p>}
                    </div>

                    {/* Ideal Launch week */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="preferredDate" className={labelClass('date')}>
                        Target Launch Date <span className={requiredClass('date')}>*</span>
                      </label>
                      <input
                        type="date"
                        id="preferredDate"
                        required
                        min={formatLocalISODate()}
                        value={preferredDate}
                        onChange={(e) => {
                          setPreferredDate(e.target.value);
                          if (errors.date) setErrors(prev => ({ ...prev, date: '' }));
                        }}
                        className={fieldClass('date', 'w-full h-11 px-3.5 py-2 rounded-xl')}
                      />
                      {errors.date && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.date}</p>}
                    </div>

                    {/* Target Budget capacity */}
                    <div className="space-y-1.5 min-w-0">
                      <label htmlFor="budget" className={labelClass('budget')}>
                        Estimated Budget ({selectedCurrency.code} {selectedCurrency.symbol}) <span className={requiredClass('budget')}>*</span>
                      </label>
                      <input
                        type="number"
                        id="budget"
                        required
                        step="any"
                        inputMode="numeric"
                        placeholder={`e.g. ${Math.round(convertAmount(15000))}`}
                        value={budget}
                        onChange={(e) => {
                          setBudget(e.target.value);
                          if (errors.budget) setErrors(prev => ({ ...prev, budget: '' }));
                        }}
                        className={fieldClass('budget', 'w-full h-11 px-3.5 py-2 rounded-xl')}
                      />
                      {errors.budget && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.budget}</p>}
                    </div>
                  </div>
                </div>

                {/* Interactive budget advice message */}
                {budgetAdvice && (
                  <div className={`p-3.5 border rounded-xl text-xs font-semibold leading-relaxed flex items-start gap-2 ${
                    budgetAdvice.includes('Alert:')
                      ? 'bg-amber-50 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900/45 text-amber-800 dark:text-amber-300'
                      : 'bg-purple-50/60 dark:bg-purple-950/25 border-purple-200 dark:border-[#582090]/30 text-[#582090] dark:text-[#d8b4fe]'
                  }`}>
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{budgetAdvice}</span>
                  </div>
                )}

                {/* Detailed project guidelines description */}
                <div className="space-y-1.5">
                  <div className={`flex justify-between items-center gap-2 text-[11px] ${errors.message ? 'text-red-500 dark:text-red-400' : 'text-slate-400'}`}>
                    <label htmlFor="userMessage" className={labelClass('message')}>
                      Project Brief &amp; Goals <span className={requiredClass('message')}>*</span>
                    </label>
                    <span className="font-mono text-[11px] shrink-0">{userMessage.length} / 2000</span>
                  </div>
                  <textarea
                    id="userMessage"
                    required
                    maxLength={2000}
                    rows={4}
                    placeholder="Share your goals, key features, links, or timeline constraints..."
                    value={userMessage}
                    onChange={(e) => {
                      setUserMessage(e.target.value);
                      if (errors.message) setErrors(prev => ({ ...prev, message: '' }));
                    }}
                    className={fieldClass('message', 'w-full px-3.5 py-2.5 rounded-xl resize-y')}
                  />
                  {errors.message && <p className="text-[11px] text-red-600 dark:text-red-400 font-bold" role="alert">{errors.message}</p>}
                </div>

                <BotGuardField guard={botGuard} action="contact" compact />

                {/* Submission CTA button */}
                <div className="pt-1">
                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 300, damping: 22 }}
                    style={{ backgroundColor: '#582090', color: '#ffffff' }}
                    className="w-full py-4 cursor-pointer font-black text-xs uppercase tracking-wider rounded-xl hover:opacity-95 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Sending Inquiry...
                      </>
                    ) : (
                      <>
                        Send Project Inquiry
                        <ArrowUpRight size={16} />
                      </>
                    )}
                  </motion.button>
                </div>
              </form>
            )}
          </motion.div>
        </div>

        {/* 3. INTERACTIVE WORLD MAP */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={cardViewport}
          transition={{ duration: 0.6 }}
          className="mt-10"
        >
          <MaVionix3DMap />
        </motion.div>
      </div>
    </div>
  );
}
