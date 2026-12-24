import { RENT_PRICE_HINTS } from './listingKind';

interface ParsedPrice {
  price: number;
  currency?: string;
  isRent?: boolean;
}

/**
 * Convert a raw numeric string (after stripping currency/suffix) into a
 * plain float string, handling all European real-estate price formats:
 *   "1.200.000"    → "1200000"   dot-thousands (Croatian/Balkan/Greek)
 *   "1,200,000"    → "1200000"   comma-thousands (US/UK)
 *   "1.200.000,50" → "1200000.5" EU: dot-thousands + comma-decimal
 *   "1,200,000.50" → "1200000.5" US: comma-thousands + dot-decimal
 *   "1.200,50"     → "1200.5"    EU short
 *   "1,200.50"     → "1200.5"    US short
 *   "1 200 000"    → "1200000"   space-thousands (French/Slavic)
 *   "1 200,50"     → "1200.5"    space-thousands + comma-decimal
 *   "1.200"        → "1200"      single dot with 3-digit group → thousands
 *   "1,200"        → "1200"      single comma with 3-digit group → thousands
 *   "120.5"        → "120.5"     plain decimal
 *   "120,5"        → "120.5"     comma decimal (Balkan style)
 */
const normalizePriceNumeric = (raw: string): string => {
  // Collapse all Unicode whitespace variants and apostrophe/quote thousands separators.
  //   = non-breaking space (very common on European RE sites),   = thin space,
  //   = narrow no-break space,   = figure space,   = punctuation space.
  let s = raw.replace(/[       　'’]/g, ' ').trim();

  // Consolidate ANY spaces between digits into nothing (space-as-thousands separator).
  // Single space between digit groups: "1 200 000" or "620 000" → "1200000" / "620000"
  if (/\d[ \t]+\d/.test(s)) {
    s = s.replace(/(\d)[ \t]+(?=\d)/g, '$1');
  }

  const dots   = (s.match(/\./g) ?? []).length;
  const commas = (s.match(/,/g) ?? []).length;

  if (!dots && !commas) return s;

  // EU: dot-thousands + comma-decimal  e.g. "1.200.000,50" / "1.200,50"
  if (commas === 1 && /,\d{1,2}$/.test(s) && dots >= 1) {
    return s.replace(/\./g, '').replace(',', '.');
  }

  // US: comma-thousands + dot-decimal  e.g. "1,200,000.50" / "1,200.50"
  if (dots === 1 && /\.\d{1,2}$/.test(s) && commas >= 1) {
    return s.replace(/,/g, '');
  }

  // Pure dot-thousands (all segments exactly 3 digits): "1.200.000" / "620.000"
  if (!commas && /^\d{1,3}(\.\d{3})+$/.test(s.trim())) {
    return s.replace(/\./g, '');
  }

  // Pure comma-thousands (all segments exactly 3 digits): "1,200,000"
  if (!dots && /^\d{1,3}(,\d{3})+$/.test(s.trim())) {
    return s.replace(/,/g, '');
  }

  // Single dot — use digit-count heuristic:
  // ".nnn" (exactly 3 digits after dot) → thousands separator ("620.000" → 620000)
  // ".n" / ".nn" → decimal point ("120.5" → 120.5)
  if (dots === 1 && !commas) {
    const afterDot = s.split('.')[1] ?? '';
    if (afterDot.length === 3) return s.replace('.', '');
    return s;
  }

  // Single comma — same heuristic.
  if (commas === 1 && !dots) {
    const afterComma = s.split(',')[1] ?? '';
    if (afterComma.length === 3) return s.replace(',', '');
    return s.replace(',', '.');
  }

  // Fallback: strip separators (rare mixed formats).
  return s.replace(/[.,]/g, '');
};

export const parsePrice = (input: unknown): ParsedPrice | null => {
  if (input == null) return null;
  // For bare numbers (e.g. from JSON-LD "price": 620), return directly only
  // when it's already in a plausible RE range. Sub-1000 values are often
  // dot-thousands strings that the JSON parser already collapsed (620.000→620),
  // so we return null to let the HTML label extractor take priority.
  if (typeof input === 'number' && Number.isFinite(input)) {
    if (input < 1000) return null;
    return { price: input };
  }
  const str = String(input).trim();
  if (!str) return null;

  const isRent = RENT_PRICE_HINTS.test(str);

  // All currencies used across Balkan + wider Europe.
  const CURRENCY_RE = /(€|EUR|USD|\$|GBP|£|CHF|RSD|HRK|kn|MKD|ден|BAM|KM|RON|BGN|лв\.?|ALL|Lek|HUF|Ft|TRY|TL|PLN|CZK|SEK|NOK|DKK|UAH|RUB)/i;
  const currencyMatch = str.match(CURRENCY_RE);
  let currency = currencyMatch?.[0]?.trim()
    .replace(/€/g, 'EUR').replace(/\$/g, 'USD').replace(/£/g, 'GBP')
    .replace(/kn/gi, 'HRK').replace(/km/gi, 'BAM')
    .replace(/лв\.?/gi, 'BGN').replace(/ден/gi, 'MKD')
    .replace(/lek/gi, 'ALL').replace(/ft/gi, 'HUF')
    .replace(/tl/gi, 'TRY')
    .toUpperCase();
  // If no currency symbol was found, leave it undefined rather than guessing.
  if (currency === undefined) currency = undefined;

  // Strip everything except digits and separator characters.
  let numeric = str
    .replace(new RegExp(CURRENCY_RE.source, 'gi'), '')
    .replace(/\/\s*(mo|month|mese|monat|mois)\b/gi, '')
    .replace(/(po\s+m(ese|jese)cu|mes\.|m(jese|ese)čno|μήνα|monatlich|par\s+mois|al\s+mes)/gi, '')
    .trim();

  if (!numeric) return null;

  numeric = normalizePriceNumeric(numeric);

  const num = parseFloat(numeric);
  if (!Number.isFinite(num)) return null;
  return { price: num, currency, isRent };
};

export const extractPriceFromText = (text: unknown): ParsedPrice | null => {
  if (!text || typeof text !== 'string') return null;
  const t = text.replace(/\s+/g, ' ');
  // Currency must be adjacent to the number. Reject sub-100 (likely fees,
  // deposits, or service charges) and >100M (typo / wrong currency).
  const patterns = [
    /(€|EUR|USD|\$|GBP|£|CHF|RSD|HRK|kn|MKD|ден|BAM|KM|RON|BGN|лв\.?|ALL|Lek|HUF|Ft|TRY|TL|PLN|CZK|SEK|NOK|DKK)\s*([\d][\d.,\s]*[\d](?:\s*[KMB])?)(?!\d)/i,
    /(?<!\d)([\d][\d.,\s]*[\d](?:\s*[KMB])?)\s*(€|EUR|USD|\$|GBP|£|CHF|RSD|HRK|kn|MKD|ден|BAM|KM|RON|BGN|лв\.?|ALL|Lek|HUF|Ft|TRY|TL|PLN|CZK|SEK|NOK|DKK)\b/i,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(t);
    if (!match) continue;
    const currency = /[€$£]|EUR|USD|GBP|CHF|RSD|HRK|kn|MKD|ден|BAM|KM|RON|BGN|лв\.?|ALL|Lek|HUF|Ft|TRY|TL|PLN|CZK|SEK|NOK|DKK/i.test(match[1]) ? match[1] : match[2];
    const numStr = currency === match[1] ? match[2] : match[1];
    const parsed = parsePrice(`${currency}${numStr}`);
    if (parsed && parsed.price >= 100 && parsed.price <= 100_000_000) return parsed;
  }
  return null;
};

/** Numeric price of a raw price value ("150.000 €", 150000, "EUR 1,2M"), or undefined. */
export const parsePriceAmount = (input: unknown): number | undefined => parsePrice(input)?.price;
