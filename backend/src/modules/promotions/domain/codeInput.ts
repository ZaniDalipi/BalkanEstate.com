import { date, flag, integer, list, number, oneOf, optional, text } from '../../../shared/validation';

/** What an administrator may enter for a code. Everything has bounds, so a slip cannot give unlimited money away. */

const DAY = 86_400_000;
const MAX_VALID_DAYS = 5 * 366;
const CODE = /^[A-Za-z0-9_-]+$/;
export const PROMOTION_DAYS = [7, 15, 30, 60, 90] as const;
const TIERS = ['featured', 'highlight', 'premium'] as const;

const codeText = text({ min: 3, max: 50, pattern: CODE });
const until = (now: Date) => date({ min: new Date(now.getTime() - DAY), max: new Date(now.getTime() + MAX_VALID_DAYS * DAY) });
const amount = number({ min: 0, max: 100_000, maxDecimals: 2 });
const discountValue = number({ min: 0.01, max: 100_000, maxDecimals: 2 });
const DISCOUNT_TYPES = ['percentage', 'fixed'] as const;
/** Codes for residences have a page of their own. */
export const CODE_SOURCES = ['admin', 'promotion', 'referral', 'seasonal', 'gamification'] as const;

const shared = (now: Date) => ({
  discountType: optional(oneOf(DISCOUNT_TYPES)),
  discountValue,
  validUntil: until(now),
  usageLimit: optional(integer({ min: 1, max: 100_000 })),
  applicablePlans: optional(list(text({ max: 100, pattern: CODE }), { max: 50 })),
  source: optional(oneOf(CODE_SOURCES)),
});

export const newCodeShape = (now: Date) => ({
  ...shared(now), code: codeText, validFrom: optional(date()), description: optional(text({ max: 500 })),
  minPurchaseAmount: optional(amount), minimumPurchaseAmount: optional(amount), maxDiscountAmount: optional(amount),
});

export const bulkCodeShape = (now: Date) => ({
  ...shared(now), count: integer({ min: 1, max: 100 }), prefix: optional(text({ max: 20, pattern: CODE })),
});

const couponShape = {
  description: optional(text({ max: 500 })),
  applicableTiers: optional(list(oneOf(TIERS), { max: TIERS.length })),
  minimumPurchaseAmount: optional(amount),
  notes: optional(text({ max: 1_000 })),
  isPublic: optional(flag()),
  /** 0 in the form means "no limit". */
  maxTotalUses: optional(integer({ min: 0, max: 1_000_000 })),
  maxUsesPerUser: optional(integer({ min: 1, max: 1_000 })),
};

export const newCouponShape = (now: Date) => ({
  ...couponShape, code: codeText, discountType: oneOf(DISCOUNT_TYPES), validFrom: optional(date()), validUntil: until(now),
  /** A fixed coupon of 0 that names days in its description gives a longer trial. */
  discountValue: number({ min: 0, max: 100_000, maxDecimals: 2 }),
  applicableDurations: optional(list(integer({ min: 1, max: 365 }), { max: PROMOTION_DAYS.length })),
});

export const couponChangeShape = {
  ...couponShape,
  validUntil: optional(date()),
  status: optional(oneOf(['active', 'expired', 'disabled'] as const)),
};

/** Rules that concern two fields at once: the field and the reason, or null. */
export const codeMismatch = (
  input: { discountType?: string; discountValue: number; validFrom?: Date; validUntil: Date; applicableDurations?: number[] },
): { field: string; reason: string } | null => {
  const percent = (input.discountType ?? 'percentage') === 'percentage';
  if (percent && (input.discountValue <= 0 || input.discountValue > 100)) return { field: 'discountValue', reason: 'must be between 0 and 100 percent' };
  if (input.validFrom && input.validFrom >= input.validUntil) return { field: 'validUntil', reason: 'must be after the first day' };
  const wrong = input.applicableDurations?.filter((days) => !(PROMOTION_DAYS as readonly number[]).includes(days));
  if (wrong?.length) return { field: 'applicableDurations', reason: `must be among ${PROMOTION_DAYS.join(', ')}` };
  return null;
};
