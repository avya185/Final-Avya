/**
 * Parses the starting numeric INR amount from pricing strings such as:
 * - "INR 7,999" -> 7999
 * - "INR 499 (starter workflow)" -> 499
 * - "INR 0.80 / unit" -> 0.8
 * - "INR 75k - 2L" -> 75000
 * - "Enterprise Custom" -> null
 */
export function parsePriceAmount(priceStr?: string | null): number | null {
  if (!priceStr) return null;
  const match = priceStr.match(/(\d[\d,]*(?:\.\d+)?)\s*([kKlL])?/);
  if (!match) return null;

  const rawNum = parseFloat(match[1].replace(/,/g, ''));
  if (!Number.isFinite(rawNum) || rawNum <= 0) return null;

  const suffix = match[2]?.toLowerCase();
  if (suffix === 'k') return rawNum * 1000;
  if (suffix === 'l') return rawNum * 100000;
  return rawNum;
}

/**
 * Extracts a trailing per-unit qualifier if present (e.g. " / batch unit", " / unit", " / mo").
 */
export function extractPriceUnit(priceStr?: string | null): string {
  if (!priceStr) return '';
  const match = priceStr.match(/\/\s*(batch\s+unit|unit|page|hr|day|mo|month)\b/i);
  return match ? ` / ${match[1].replace(/\s+/g, ' ').toLowerCase()}` : '';
}

/**
 * Returns the 25%-discounted starter budget in INR, keeping 2 decimals for sub-10 unit prices.
 */
export function getDiscountedStarterINR(priceStr?: string | null): number | null {
  const base = parsePriceAmount(priceStr);
  if (base === null) return null;
  const rawPromo = base * 0.75;
  return base < 10 ? Number(rawPromo.toFixed(2)) : Math.floor(rawPromo);
}

/**
 * Formats a Date object as local YYYY-MM-DD (avoids UTC drift from toISOString()).
 */
export function formatLocalISODate(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
