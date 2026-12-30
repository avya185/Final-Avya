import rawCountryCodes from '../data/countryCodes.json';

export interface CountryInfo {
  iso2: string;
  name: string;
  displayName: string;
  dialCode: string;
}

export interface PhoneFormatRule {
  minDigits: number;
  maxDigits: number;
  groups: number[];
  style?: 'space' | 'us' | 'br';
  placeholder: string;
  example: string;
}

const cleanCountryName = (name: string): string =>
  name.replace(/\s*\([^)]*\)\s*$/, '').trim() || name.trim();

export const PHONE_COUNTRIES: CountryInfo[] = (rawCountryCodes as Array<{ iso2: string; name: string; dialCode: string }>)
  .map((c) => ({
    iso2: c.iso2.toLowerCase(),
    name: c.name,
    displayName: cleanCountryName(c.name),
    dialCode: c.dialCode.startsWith('+') ? c.dialCode : `+${c.dialCode}`,
  }))
  .sort((a, b) => a.displayName.localeCompare(b.displayName));

const COUNTRY_BY_ISO2 = new Map<string, CountryInfo>(
  PHONE_COUNTRIES.map((c) => [c.iso2, c])
);

export const POPULAR_COUNTRY_ISO2 = ['in', 'us', 'gb', 'ae', 'ca', 'au', 'sg', 'de', 'fr', 'jp'];

export function getCountryByIso2(iso2?: string | null): CountryInfo {
  if (iso2) {
    const found = COUNTRY_BY_ISO2.get(iso2.toLowerCase());
    if (found) return found;
  }
  return COUNTRY_BY_ISO2.get('in') || PHONE_COUNTRIES[0];
}

// Country ISO2 -> currency code supported in CurrencyContext
const EUROZONE_ISO2 = new Set([
  'at', 'be', 'cy', 'de', 'ee', 'es', 'fi', 'fr', 'gr', 'hr',
  'ie', 'it', 'lt', 'lu', 'lv', 'mt', 'nl', 'pt', 'si', 'sk',
]);

export function mapCountryToCurrencyCode(iso2?: string | null): string {
  const code = (iso2 || '').toLowerCase();
  if (code === 'in') return 'INR';
  if (code === 'us') return 'USD';
  if (code === 'gb') return 'GBP';
  if (code === 'ae') return 'AED';
  if (code === 'au') return 'AUD';
  if (code === 'ca') return 'CAD';
  if (code === 'sg') return 'SGD';
  if (code === 'jp') return 'JPY';
  if (EUROZONE_ISO2.has(code)) return 'EUR';
  return 'USD';
}

// Exact IANA timezone -> ISO2 mapping (checked before region prefix heuristics)
const EXACT_TIMEZONE_TO_ISO2: Record<string, string> = {
  'Asia/Kolkata': 'in',
  'Asia/Calcutta': 'in',
  'Asia/Dubai': 'ae',
  'Asia/Riyadh': 'sa',
  'Asia/Qatar': 'qa',
  'Asia/Kuwait': 'kw',
  'Asia/Bahrain': 'bh',
  'Asia/Muscat': 'om',
  'Asia/Singapore': 'sg',
  'Asia/Kuala_Lumpur': 'my',
  'Asia/Kuching': 'my',
  'Asia/Tokyo': 'jp',
  'Asia/Seoul': 'kr',
  'Asia/Shanghai': 'cn',
  'Asia/Urumqi': 'cn',
  'Asia/Hong_Kong': 'hk',
  'Asia/Macau': 'mo',
  'Asia/Taipei': 'tw',
  'Asia/Manila': 'ph',
  'Asia/Jakarta': 'id',
  'Asia/Makassar': 'id',
  'Asia/Jayapura': 'id',
  'Asia/Pontianak': 'id',
  'Asia/Bangkok': 'th',
  'Asia/Ho_Chi_Minh': 'vn',
  'Asia/Saigon': 'vn',
  'Asia/Karachi': 'pk',
  'Asia/Dhaka': 'bd',
  'Asia/Colombo': 'lk',
  'Asia/Kathmandu': 'np',
  'Asia/Katmandu': 'np',
  'Asia/Jerusalem': 'il',
  'Asia/Tehran': 'ir',
  'Asia/Baghdad': 'iq',
  'Asia/Amman': 'jo',
  'Asia/Beirut': 'lb',
  'Europe/London': 'gb',
  'Europe/Belfast': 'gb',
  'Europe/Dublin': 'ie',
  'Europe/Paris': 'fr',
  'Europe/Berlin': 'de',
  'Europe/Busingen': 'de',
  'Europe/Madrid': 'es',
  'Europe/Rome': 'it',
  'Europe/Amsterdam': 'nl',
  'Europe/Brussels': 'be',
  'Europe/Lisbon': 'pt',
  'Europe/Vienna': 'at',
  'Europe/Zurich': 'ch',
  'Europe/Stockholm': 'se',
  'Europe/Oslo': 'no',
  'Europe/Copenhagen': 'dk',
  'Europe/Helsinki': 'fi',
  'Europe/Warsaw': 'pl',
  'Europe/Prague': 'cz',
  'Europe/Athens': 'gr',
  'Europe/Istanbul': 'tr',
  'Europe/Bucharest': 'ro',
  'Europe/Budapest': 'hu',
  'Europe/Kyiv': 'ua',
  'Europe/Kiev': 'ua',
  'Europe/Moscow': 'ru',
  'America/Toronto': 'ca',
  'America/Vancouver': 'ca',
  'America/Edmonton': 'ca',
  'America/Winnipeg': 'ca',
  'America/Halifax': 'ca',
  'America/Montreal': 'ca',
  'America/Regina': 'ca',
  'America/St_Johns': 'ca',
  'America/Whitehorse': 'ca',
  'America/Yellowknife': 'ca',
  'America/Iqaluit': 'ca',
  'America/New_York': 'us',
  'America/Chicago': 'us',
  'America/Denver': 'us',
  'America/Los_Angeles': 'us',
  'America/Phoenix': 'us',
  'America/Anchorage': 'us',
  'America/Juneau': 'us',
  'America/Boise': 'us',
  'America/Detroit': 'us',
  'Pacific/Honolulu': 'us',
  'America/Mexico_City': 'mx',
  'America/Monterrey': 'mx',
  'America/Tijuana': 'mx',
  'America/Cancun': 'mx',
  'America/Sao_Paulo': 'br',
  'America/Manaus': 'br',
  'America/Fortaleza': 'br',
  'America/Recife': 'br',
  'America/Belem': 'br',
  'America/Argentina/Buenos_Aires': 'ar',
  'America/Buenos_Aires': 'ar',
  'America/Bogota': 'co',
  'America/Santiago': 'cl',
  'America/Lima': 'pe',
  'Pacific/Auckland': 'nz',
  'Pacific/Chatham': 'nz',
  'Africa/Johannesburg': 'za',
  'Africa/Lagos': 'ng',
  'Africa/Nairobi': 'ke',
  'Africa/Cairo': 'eg',
  'Africa/Casablanca': 'ma',
  'Africa/Accra': 'gh',
};

export function detectLocalCountryIso2(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      const exact = EXACT_TIMEZONE_TO_ISO2[tz];
      if (exact && COUNTRY_BY_ISO2.has(exact)) return exact;
      if (tz.startsWith('Australia/')) return 'au';
      if (tz.startsWith('America/Indiana/') || tz.startsWith('America/Kentucky/') || tz.startsWith('US/')) return 'us';
      if (tz.startsWith('Canada/')) return 'ca';
      if (tz.startsWith('Brazil/')) return 'br';
    }

    const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lang of languages) {
      if (!lang) continue;
      const parts = lang.split(/[-_]/);
      if (parts.length >= 2) {
        const region = parts[parts.length - 1].toLowerCase();
        if (region.length === 2 && COUNTRY_BY_ISO2.has(region)) {
          return region;
        }
      }
    }
  } catch {
    // Ignore restricted Intl/navigator contexts
  }
  return 'in';
}

const GEO_CACHE_KEY = 'mavionix-detected-geo';
const GEO_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

let inFlightGeoPromise: Promise<string> | null = null;

/**
 * Resolves the visitor's country ISO2 code via cached IP lookup with instant timezone/locale fallback.
 * Shares a single deduplicated request across CurrencyContext, ContactSection, and CareersSection.
 */
export async function detectUserCountryIso2(): Promise<string> {
  const localIso2 = detectLocalCountryIso2();

  try {
    const rawCached = window.sessionStorage.getItem(GEO_CACHE_KEY);
    if (rawCached) {
      const parsed = JSON.parse(rawCached) as { iso2?: string; ts?: number };
      if (parsed.iso2 && COUNTRY_BY_ISO2.has(parsed.iso2) && parsed.ts && Date.now() - parsed.ts < GEO_CACHE_TTL_MS) {
        return parsed.iso2;
      }
    }
  } catch {
    // Ignore storage issues
  }

  if (inFlightGeoPromise) return inFlightGeoPromise;

  inFlightGeoPromise = (async () => {
    const endpoints: Array<{ url: string; readIso2: (data: any) => string }> = [
      {
        url: 'https://get.geojs.io/v1/ip/country.json',
        readIso2: (data) => (typeof data?.country === 'string' ? data.country.toLowerCase() : ''),
      },
      {
        url: 'https://api.country.is/',
        readIso2: (data) => (typeof data?.country === 'string' ? data.country.toLowerCase() : ''),
      },
    ];

    try {
      for (const endpoint of endpoints) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 3000);
        try {
          const response = await fetch(endpoint.url, { signal: controller.signal });
          if (!response.ok) continue;
          const data = await response.json();
          const remoteIso2 = endpoint.readIso2(data);
          if (remoteIso2 && COUNTRY_BY_ISO2.has(remoteIso2)) {
            try {
              window.sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify({ iso2: remoteIso2, ts: Date.now() }));
            } catch {
              // Ignore storage quota errors
            }
            return remoteIso2;
          }
        } catch {
          // Offline, timeout, or privacy/ad-blocker blocked lookup — try next fallback
        } finally {
          window.clearTimeout(timeoutId);
        }
      }
    } finally {
      inFlightGeoPromise = null;
    }

    try {
      window.sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify({ iso2: localIso2, ts: Date.now() }));
    } catch {
      // Ignore storage quota errors
    }
    return localIso2;
  })();

  return inFlightGeoPromise;
}

const DEFAULT_PHONE_RULE: PhoneFormatRule = {
  minDigits: 7,
  maxDigits: 15,
  groups: [3, 3, 4, 5],
  style: 'space',
  placeholder: '123 456 7890',
  example: '123 456 7890',
};

const PHONE_RULES: Record<string, PhoneFormatRule> = {
  in: { minDigits: 10, maxDigits: 10, groups: [5, 5], style: 'space', placeholder: '98765 43210', example: '98765 43210' },
  us: { minDigits: 10, maxDigits: 10, groups: [3, 3, 4], style: 'us', placeholder: '(415) 555-0199', example: '(415) 555-0199' },
  ca: { minDigits: 10, maxDigits: 10, groups: [3, 3, 4], style: 'us', placeholder: '(416) 555-0199', example: '(416) 555-0199' },
  gb: { minDigits: 10, maxDigits: 11, groups: [4, 6], style: 'space', placeholder: '7700 900123', example: '7700 900123' },
  ae: { minDigits: 9, maxDigits: 9, groups: [2, 3, 4], style: 'space', placeholder: '50 123 4567', example: '50 123 4567' },
  au: { minDigits: 9, maxDigits: 10, groups: [3, 3, 3], style: 'space', placeholder: '412 345 678', example: '412 345 678' },
  sg: { minDigits: 8, maxDigits: 8, groups: [4, 4], style: 'space', placeholder: '9123 4567', example: '9123 4567' },
  sa: { minDigits: 9, maxDigits: 9, groups: [2, 3, 4], style: 'space', placeholder: '50 123 4567', example: '50 123 4567' },
  qa: { minDigits: 8, maxDigits: 8, groups: [4, 4], style: 'space', placeholder: '5012 3456', example: '5012 3456' },
  kw: { minDigits: 8, maxDigits: 8, groups: [4, 4], style: 'space', placeholder: '5012 3456', example: '5012 3456' },
  bh: { minDigits: 8, maxDigits: 8, groups: [4, 4], style: 'space', placeholder: '3612 3456', example: '3612 3456' },
  om: { minDigits: 8, maxDigits: 8, groups: [4, 4], style: 'space', placeholder: '9212 3456', example: '9212 3456' },
  de: { minDigits: 7, maxDigits: 12, groups: [4, 7], style: 'space', placeholder: '1512 3456789', example: '1512 3456789' },
  fr: { minDigits: 9, maxDigits: 10, groups: [1, 2, 2, 2, 2], style: 'space', placeholder: '6 12 34 56 78', example: '6 12 34 56 78' },
  es: { minDigits: 9, maxDigits: 9, groups: [3, 2, 2, 2], style: 'space', placeholder: '612 34 56 78', example: '612 34 56 78' },
  it: { minDigits: 9, maxDigits: 10, groups: [3, 3, 4], style: 'space', placeholder: '312 345 6789', example: '312 345 6789' },
  nl: { minDigits: 9, maxDigits: 9, groups: [1, 8], style: 'space', placeholder: '6 12345678', example: '6 12345678' },
  jp: { minDigits: 9, maxDigits: 11, groups: [2, 4, 4], style: 'space', placeholder: '90 1234 5678', example: '90 1234 5678' },
  kr: { minDigits: 9, maxDigits: 11, groups: [2, 4, 4], style: 'space', placeholder: '10 1234 5678', example: '10 1234 5678' },
  cn: { minDigits: 11, maxDigits: 11, groups: [3, 4, 4], style: 'space', placeholder: '138 0013 8000', example: '138 0013 8000' },
  my: { minDigits: 9, maxDigits: 10, groups: [2, 4, 4], style: 'space', placeholder: '12 345 6789', example: '12 345 6789' },
  pk: { minDigits: 10, maxDigits: 10, groups: [3, 7], style: 'space', placeholder: '300 1234567', example: '300 1234567' },
  bd: { minDigits: 10, maxDigits: 10, groups: [4, 6], style: 'space', placeholder: '1712 345678', example: '1712 345678' },
  np: { minDigits: 10, maxDigits: 10, groups: [4, 6], style: 'space', placeholder: '9841 234567', example: '9841 234567' },
  lk: { minDigits: 9, maxDigits: 9, groups: [2, 3, 4], style: 'space', placeholder: '71 234 5678', example: '71 234 5678' },
  za: { minDigits: 9, maxDigits: 9, groups: [2, 3, 4], style: 'space', placeholder: '71 123 4567', example: '71 123 4567' },
  ng: { minDigits: 10, maxDigits: 10, groups: [3, 3, 4], style: 'space', placeholder: '802 123 4567', example: '802 123 4567' },
  ke: { minDigits: 9, maxDigits: 9, groups: [3, 6], style: 'space', placeholder: '712 345678', example: '712 345678' },
  nz: { minDigits: 8, maxDigits: 10, groups: [2, 3, 4], style: 'space', placeholder: '21 123 4567', example: '21 123 4567' },
  br: { minDigits: 10, maxDigits: 11, groups: [2, 5, 4], style: 'br', placeholder: '(11) 98765-4321', example: '(11) 98765-4321' },
  mx: { minDigits: 10, maxDigits: 10, groups: [2, 4, 4], style: 'space', placeholder: '55 1234 5678', example: '55 1234 5678' },
  ph: { minDigits: 10, maxDigits: 10, groups: [3, 3, 4], style: 'space', placeholder: '917 123 4567', example: '917 123 4567' },
  id: { minDigits: 9, maxDigits: 12, groups: [3, 4, 4], style: 'space', placeholder: '812 3456 7890', example: '812 3456 7890' },
  th: { minDigits: 9, maxDigits: 9, groups: [2, 3, 4], style: 'space', placeholder: '81 234 5678', example: '81 234 5678' },
  vn: { minDigits: 9, maxDigits: 10, groups: [2, 3, 4], style: 'space', placeholder: '91 234 5678', example: '91 234 5678' },
};

export function getPhoneRule(iso2?: string | null): PhoneFormatRule {
  if (!iso2) return DEFAULT_PHONE_RULE;
  return PHONE_RULES[iso2.toLowerCase()] || DEFAULT_PHONE_RULE;
}

export function extractPhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

/**
 * Formats a local digit string according to the selected country's mask.
 */
export function formatPhoneDigits(iso2: string, rawDigits: string): string {
  const rule = getPhoneRule(iso2);
  const digits = extractPhoneDigits(rawDigits).slice(0, rule.maxDigits);
  if (!digits) return '';

  if (rule.style === 'us') {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  }

  if (rule.style === 'br') {
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  }

  const parts: string[] = [];
  let cursor = 0;
  for (const len of rule.groups) {
    if (cursor >= digits.length) break;
    parts.push(digits.slice(cursor, cursor + len));
    cursor += len;
  }
  if (cursor < digits.length) {
    parts.push(digits.slice(cursor));
  }
  return parts.join(' ');
}

/**
 * Strips an accidentally pasted leading country dial code, clamps to country maxDigits, and formats live.
 */
export function sanitizeAndFormatPhoneInput(iso2: string, rawValue: string): string {
  const country = getCountryByIso2(iso2);
  const rule = getPhoneRule(country.iso2);
  const dialDigits = extractPhoneDigits(country.dialCode);
  let digits = extractPhoneDigits(rawValue);

  if (dialDigits && digits.startsWith(dialDigits)) {
    const pastedWithPlus = rawValue.trim().startsWith('+');
    if (pastedWithPlus || digits.length > rule.maxDigits) {
      digits = digits.slice(dialDigits.length);
    }
  }

  return formatPhoneDigits(country.iso2, digits);
}

/**
 * Formats full international display phone number (e.g. "+91 98765 43210", "+1 (415) 555-0199").
 */
export function formatInternationalPhone(iso2: string, rawLocal: string): string {
  const country = getCountryByIso2(iso2);
  const formatted = formatPhoneDigits(country.iso2, rawLocal);
  return formatted ? `${country.dialCode} ${formatted}` : '';
}

/**
 * Validates local phone digits against the selected country's expected length range.
 * Returns null when valid, or a clear user-facing error message when invalid.
 */
export function validateLocalPhone(iso2: string, rawLocal: string): string | null {
  const country = getCountryByIso2(iso2);
  const rule = getPhoneRule(country.iso2);
  const digits = extractPhoneDigits(rawLocal);

  if (digits.length < rule.minDigits || digits.length > rule.maxDigits) {
    const lenLabel = rule.minDigits === rule.maxDigits
      ? `${rule.minDigits}-digit`
      : `${rule.minDigits}-${rule.maxDigits} digit`;
    return `Enter a valid ${lenLabel} ${country.displayName} number (e.g. ${rule.example})`;
  }
  return null;
}

/**
 * Builds the WhatsApp numeric string (country code + local digits, no punctuation).
 */
export function toWhatsAppDigits(iso2: string, rawLocal: string): string {
  const country = getCountryByIso2(iso2);
  return `${extractPhoneDigits(country.dialCode)}${extractPhoneDigits(rawLocal)}`;
}
