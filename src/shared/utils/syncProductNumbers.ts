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
}

// "250 listings", "Unlimited active listings", "400 Listings/Year"
const LISTINGS = /(\d[\d,.]*|\bunlimited)(\s+(?:active\s+|private\s+)?listings?\b)(\s*(?:per\s+|\/\s*)(?:month|year)\b)?/gi;

type CountField = Exclude<keyof ProductNumbers, 'billingPeriod'>;

// Field -> the number written in front of these words
const COUNTS: Array<[CountField, RegExp]> = [
  ['promotionCoupons', /(\d+|\bunlimited)(\s+(?:promo|promotion|promoted)\s+coupons?\b)/gi],
  ['agentCoupons', /(\d+|\bunlimited)(\s+agent(?:\s+invitation)?\s+coupons?\b)/gi],
  ['teamMembersLimit', /(\d+|\bunlimited)(\s+team\s+members?\b)/gi],
  ['aiInsightsLimit', /(\d+|\bunlimited)(\s+(?:AI\s+)?insights?\b(?=\s*(?:per\s|\/)))/gi],
];

// "(2 highlighted + 1 premium)"
const BREAKDOWN = /\(\s*\d+\s+(?:premium|premier|highlighted|featured)(?:\s*\+\s*\d+\s+(?:premium|premier|highlighted|featured))*\s*\)/gi;

const fieldFor = (word: string): CountField =>
  word === 'highlighted' ? 'highlightedCoupons' : word === 'featured' ? 'featuredCoupons' : 'premiumCoupons';

const display = (value: number) => (value === -1 ? 'Unlimited' : value.toLocaleString('en-US'));

const PERIODS: Record<string, string> = { yearly: ' per year', monthly: ' per month' };

/** Rewrite each part of a coupon breakdown, dropping the kinds the product no longer includes. */
function syncBreakdown(breakdown: string, product: ProductNumbers): string {
  const parts = breakdown
    .slice(1, -1)
    .split('+')
    .map((part) => {
      const [written, word] = part.trim().split(/\s+/);
      const value = product[fieldFor(word.toLowerCase())] ?? Number(written);
      return value ? `${display(value)} ${word}` : '';
    })
    .filter(Boolean);
  return parts.length ? `(${parts.join(' + ')})` : '';
}

export function syncProductNumbers(text: string, product: ProductNumbers): string {
  const { listingsLimit } = product;
  let result = text;

  // 0 or missing means the product doesn't sell the thing: leave its text alone
  if (listingsLimit) {
    result = result.replace(LISTINGS, (_match, _old, noun: string, period?: string) =>
      `${display(listingsLimit)}${noun}${period ? PERIODS[product.billingPeriod ?? ''] ?? period : ''}`,
    );
  }
  for (const [field, pattern] of COUNTS) {
    const value = product[field];
    if (value) result = result.replace(pattern, (_match, _old, noun: string) => `${display(value)}${noun}`);
  }
  return result.replace(BREAKDOWN, (match) => syncBreakdown(match, product)).trimEnd();
}
