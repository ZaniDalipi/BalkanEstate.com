/**
 * Keeps the numbers written into a product's text in step with the product itself.
 *
 * Descriptions and features are typed by hand, so they go stale when a limit is changed
 * in the database. The product's fields are what is enforced, so they win.
 */

export interface ProductNumbers {
  /** For the plan's own period: a month, or a year on yearly plans */
  listingsLimit?: number;
  billingPeriod?: string;
  promotionCoupons?: number;
  premiumCoupons?: number;
  highlightedCoupons?: number;
  featuredCoupons?: number;
  agentCoupons?: number;
  teamMembersLimit?: number;
  aiInsightsLimit?: number;
  aiMessagesLimit?: number;
  imageDescriptionLimit?: number;
  roomStyleLimit?: number;
  savedSearchesLimit?: number;
  /** A month, for a member of an agency */
  privateListings?: number;
}

// "250 listings", "Unlimited active listings", "400 Listings/Year"
const LISTINGS = /(\d[\d,.]*|\bunlimited)(\s+(?:active\s+|(private)\s+)?listings?\b)(\s*(?:per\s+|\/\s*)(?:month|year)\b)?/gi;

type CountField = Exclude<keyof ProductNumbers, 'billingPeriod'>;

// Field -> the number written in front of these words
const COUNTS: Array<[CountField, RegExp]> = [
  ['promotionCoupons', /(\d+|\bunlimited)(\s+(?:promo|promotion|promoted)\s+coupons?\b)/gi],
  ['agentCoupons', /(\d+|\bunlimited)(\s+agent(?:\s+invitation)?\s+coupons?\b)/gi],
  ['teamMembersLimit', /(\d+|\bunlimited)(\s+team\s+members?\b)/gi],
  ['aiInsightsLimit', /(\d+|\bunlimited)(\s+(?:AI\s+)?insights?\b(?=\s*(?:per\s|\/)))/gi],
  ['aiInsightsLimit', /(\d+|\bunlimited)(\s+generate\s+insights?\b)/gi],
  ['savedSearchesLimit', /(\d+|\bunlimited)(\s+saved\s+search(?:es)?\b)/gi],
  ['aiMessagesLimit', /(\d+|\bunlimited)(\s+AI\s+(?:chat\s+)?messages?\b)/gi],
  ['imageDescriptionLimit', /(\d+|\bunlimited)(\s+(?:AI\s+)?image\s+descriptions?\b)/gi],
  ['imageDescriptionLimit', /(\d+|\bunlimited)(\s+auto[\s-]label(?:ing)?\s+images?\b)/gi],
  ['roomStyleLimit', /(\d+|\bunlimited)(\s+(?:AI\s+)?room\s+styles?\b)/gi],
];

// "(2 highlighted + 1 premium)"
const BREAKDOWN = /\(\s*\d+\s+(?:premium|premier|highlighted|featured)(?:\s*\+\s*\d+\s+(?:premium|premier|highlighted|featured))*\s*\)/gi;

const fieldFor = (word: string): CountField =>
  word === 'highlighted' ? 'highlightedCoupons' : word === 'featured' ? 'featuredCoupons' : 'premiumCoupons';

const display = (value: number) => (value === -1 ? 'Unlimited' : value.toLocaleString('en-US'));

const PERIODS: Record<string, string> = { yearly: ' per year', monthly: ' per month' };

// Sold without a number: only true while the limit is -1
const UNLIMITED: Array<[CountField, RegExp, string]> = [
  ['aiMessagesLimit', /\bunlimited\s+AI\s+chat\b(?!\s+messages?)/gi, 'AI messages per month'],
  ['imageDescriptionLimit', /\bunlimited\s+auto-generate\s+image\s+descriptions?\b/gi, 'AI image descriptions per month'],
];

/** How a field is written in the text: its number, or its placeholder. */
type Write = (field: CountField, value: number) => string;

/** Rewrite each part of a coupon breakdown, dropping the kinds the product no longer includes. */
function rewriteBreakdown(breakdown: string, product: ProductNumbers, write: Write): string {
  const parts = breakdown
    .slice(1, -1)
    .split('+')
    .map((part) => {
      const [written, word] = part.trim().split(/\s+/);
      const field = fieldFor(word.toLowerCase());
      const value = product[field];
      if (value === undefined) return Number(written) ? `${written} ${word}` : '';
      return value ? `${write(field, value)} ${word}` : '';
    })
    .filter(Boolean);
  return parts.length ? `(${parts.join(' + ')})` : '';
}

function rewriteNumbers(text: string, product: ProductNumbers, write: Write): string {
  let result = text;
  // 0 or missing means the product doesn't sell the thing: leave its text alone
  result = result.replace(LISTINGS, (match, _old, noun: string, ownSide?: string, period?: string) => {
    const field = ownSide && product.privateListings ? 'privateListings' : 'listingsLimit';
    const value = product[field];
    if (!value) return match;
    // Private ones are always for a month; the others for the plan's own period
    const sold = field === 'privateListings' ? undefined : PERIODS[product.billingPeriod ?? ''];
    return `${write(field, value)}${noun}${period ? sold ?? period : ''}`;
  });
  for (const [field, pattern, sold] of UNLIMITED) {
    const value = product[field];
    if (value && value !== -1) result = result.replace(pattern, () => `${write(field, value)} ${sold}`);
  }
  for (const [field, pattern] of COUNTS) {
    const value = product[field];
    if (value) result = result.replace(pattern, (_match, _old, noun: string) => `${write(field, value)}${noun}`);
  }
  return result.replace(BREAKDOWN, (match) => rewriteBreakdown(match, product, write)).trimEnd();
}

/** The text with the product's own numbers in it, whatever was typed. */
export const syncProductNumbers = (text: string, product: ProductNumbers): string =>
  rewriteNumbers(text, product, (_field, value) => display(value));

/** The text as it should be saved: typed numbers become placeholders, so they follow the product. */
export const numbersToPlaceholders = (text: string, product: ProductNumbers): string =>
  rewriteNumbers(text, product, (field) => `{${field}}`);
