import React, { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { PHONE_COUNTRIES, POPULAR_COUNTRY_ISO2, getCountryByIso2 } from '../../utils/locationPhone';

interface CountryCodeSelectProps {
  id?: string;
  value: string;
  onChange: (iso2: string) => void;
  className?: string;
  ariaLabel?: string;
}

export default function CountryCodeSelect({
  id,
  value,
  onChange,
  className = '',
  ariaLabel = 'Country code',
}: CountryCodeSelectProps) {
  const selected = getCountryByIso2(value);

  const { popularCountries, otherCountries } = useMemo(() => {
    const popularSet = new Set(POPULAR_COUNTRY_ISO2);
    const popular = POPULAR_COUNTRY_ISO2
      .map((iso2) => PHONE_COUNTRIES.find((c) => c.iso2 === iso2))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    const others = PHONE_COUNTRIES.filter((c) => !popularSet.has(c.iso2));
    return { popularCountries: popular, otherCountries: others };
  }, []);

  return (
    <div
      className={`relative flex items-center justify-between gap-1.5 select-none focus-within:ring-2 focus-within:ring-purple-500/25 focus-within:border-[#582090] ${className}`}
    >
      <span className="flex items-center gap-1.5 min-w-0 font-semibold text-xs sm:text-sm pointer-events-none">
        <span className="font-black uppercase tracking-wide text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0">
          {selected.iso2}
        </span>
        <span className="tabular-nums truncate">{selected.dialCode}</span>
      </span>
      <ChevronDown size={14} className="shrink-0 opacity-60 pointer-events-none" aria-hidden="true" />
      <select
        id={id}
        aria-label={ariaLabel}
        value={selected.iso2}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-white text-slate-900 dark:bg-slate-950 dark:text-white"
      >
        <optgroup label="Popular">
          {popularCountries.map((country) => (
            <option key={`pop-${country.iso2}`} value={country.iso2}>
              {country.displayName} ({country.dialCode})
            </option>
          ))}
        </optgroup>
        <optgroup label="All Countries">
          {otherCountries.map((country) => (
            <option key={country.iso2} value={country.iso2}>
              {country.displayName} ({country.dialCode})
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}
