/** What a plan allows, as staff set it. -1 is unlimited. */
export interface PlanNumbers {
  listings: number;
  /** As a private seller while in an agency. */
  privateListings: number;
  savedSearches: number;
  aiMessages: number;
  aiInsights: number;
  promotionCoupons: number;
  /** Agents with a code or without a plan of their own. */
  seats: number;
}
export type ShownPlan = 'free' | 'pro' | 'proYearly' | 'buyer' | 'agency' | 'agencyAgent';
export type AllPlanNumbers = Record<ShownPlan, PlanNumbers>;

export const UNLIMITED = -1;

/** For inside a sentence, in every language. */
export const amountText = (amount: number): string => (amount === UNLIMITED ? '∞' : amount.toLocaleString('en-US'));
