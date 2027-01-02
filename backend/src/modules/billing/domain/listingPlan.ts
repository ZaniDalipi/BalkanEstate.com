import { AGENCY_AGENT_LIMITS, ENTERPRISE_TIER_LIMITS, FREE_TIER_LIMITS, PRO_TIER_LIMITS } from '../../../config/subscriptionConstants';
import { isAgencyAgentProduct } from '../../../utils/planListingLimit';
import { periodBefore } from './plan';
import { planKindOf } from './planAccess';

/**
 * How many listings a person may post, on their own and in an agency. The only
 * place that knows it: posting, importing, the screens and staff all ask here.
 */

export interface ListingNumbers {
  tier?: string;
  billingPeriod?: string;
  listingsLimit?: number;
  agencyListings?: number;
  privateListings?: number;
}

/** A plan somebody has now, with the numbers staff set for it. */
export interface HeldPlan {
  id: string;
  productId: string;
  startDate: Date;
  expirationDate: Date;
  numbers?: ListingNumbers | null;
}

export interface Membership {
  agencyId: string;
  isOwner: boolean;
  /** The agency's own plan; without a running one nobody posts for the agency. */
  runs: boolean;
  startDate: Date;
  expiresAt: Date;
  numbers?: ListingNumbers | null;
}

export interface Holder {
  plans: readonly HeldPlan[];
  membership: Membership | null;
  /** How many may be online without a plan, as staff set the Free plan. */
  freeListings?: number;
}

export interface Period { from: Date; until: Date }

/** month and year are a number of new listings; month_share is what Pro monthly adds to its agency. */
export type AmountKind = 'month' | 'year' | 'month_share' | 'agency_year';

export interface AmountRule extends Period { type: 'amount'; kind: AmountKind; planId: string; limit: number }
export interface OnlineRule { type: 'online'; limit: number; /** Which of the person's listings count. */ counts: 'private' | 'all' }
export type ListingRule = AmountRule | OnlineRule;

/** Only while the database has no Free plan. */
export const FREE_LISTINGS_ONLINE = FREE_TIER_LIMITS.LISTINGS;

export const isMonthly = (plan: Pick<HeldPlan, 'productId' | 'numbers'>): boolean =>
  plan.productId.includes('monthly') || (!plan.productId.includes('yearly') && plan.numbers?.billingPeriod === 'monthly');

/** The paid month or year that runs now, counted back from the day the plan is paid until. */
export const currentPeriod = (plan: Pick<HeldPlan, 'startDate' | 'expirationDate'>, every: 'monthly' | 'yearly', now: Date): Period => {
  let until = plan.expirationDate;
  let from = periodBefore(until, every);
  while (from > now) {
    until = from;
    from = periodBefore(until, every);
  }
  return { from: plan.startDate > from && plan.startDate <= now ? plan.startDate : from, until };
};

const isPro = (plan: HeldPlan): boolean => !isAgencyAgentProduct(plan.productId) && planKindOf(plan.productId, plan.numbers) === 'pro';
const isAgencyPlan = (plan: HeldPlan): boolean => !isAgencyAgentProduct(plan.productId) && planKindOf(plan.productId, plan.numbers) === 'agency';
const isBuyer = (plan: HeldPlan): boolean => planKindOf(plan.productId, plan.numbers) === 'buyer';

/** The Pro plan somebody pays for themselves; a yearly one first. */
export const ownPro = (plans: readonly HeldPlan[]): HeldPlan | undefined => {
  const pro = plans.filter(isPro);
  return pro.find((plan) => !isMonthly(plan)) ?? pro[0];
};

/** The plan an agency gave with one of its codes. */
export const codePlan = (plans: readonly HeldPlan[]): HeldPlan | undefined => plans.find((plan) => isAgencyAgentProduct(plan.productId));

const monthOf = (plan: HeldPlan, limit: number, now: Date): AmountRule =>
  ({ type: 'amount', kind: 'month', planId: plan.id, limit, ...currentPeriod(plan, 'monthly', now) });

const proLimits = (plan: HeldPlan) => (isMonthly(plan) ? PRO_TIER_LIMITS.MONTHLY : PRO_TIER_LIMITS.YEARLY);

const yearOf = (plan: HeldPlan, now: Date): AmountRule => ({
  type: 'amount', kind: 'year', planId: plan.id,
  limit: plan.numbers?.listingsLimit ?? PRO_TIER_LIMITS.YEARLY.LISTINGS, ...currentPeriod(plan, 'yearly', now),
});

const largest = (rules: AmountRule[]): AmountRule | undefined =>
  rules.reduce<AmountRule | undefined>((best, rule) => (!best || rule.limit > best.limit ? rule : best), undefined);

/** Private listings of somebody in an agency whose plan runs. */
const privateInAgency = ({ plans }: Holder, membership: Membership, now: Date): AmountRule | undefined => {
  const pro = ownPro(plans);
  const code = codePlan(plans);
  return largest([
    ...(pro ? [monthOf(pro, pro.numbers?.privateListings ?? proLimits(pro).PRIVATE_LISTINGS, now)] : []),
    ...(code ? [monthOf(code, code.numbers?.listingsLimit ?? AGENCY_AGENT_LIMITS.LISTINGS_PER_MONTH, now)] : []),
    ...(membership.isOwner ? [monthOf(
      { id: membership.agencyId, productId: 'agency_yearly', startDate: membership.startDate, expirationDate: membership.expiresAt },
      membership.numbers?.privateListings ?? ENTERPRISE_TIER_LIMITS.PRIVATE_LISTINGS, now,
    )] : []),
  ]);
};

/** What somebody may post for themselves: as a private seller, or as anything when they are in no agency. */
export const ownListingRule = (holder: Holder, now = new Date()): ListingRule => {
  const { plans, membership, freeListings = FREE_LISTINGS_ONLINE } = holder;
  if (membership?.runs) return privateInAgency(holder, membership, now) ?? { type: 'online', limit: freeListings, counts: 'private' };

  const pro = ownPro(plans);
  if (pro) return isMonthly(pro) ? monthOf(pro, pro.numbers?.listingsLimit ?? PRO_TIER_LIMITS.MONTHLY.LISTINGS, now) : yearOf(pro, now);
  // The days a code plan still runs after its agency was deleted
  const code = codePlan(plans);
  if (code) return monthOf(code, code.numbers?.listingsLimit ?? AGENCY_AGENT_LIMITS.LISTINGS_PER_MONTH, now);
  // An agency plan bought before the agency is made
  const agency = plans.find(isAgencyPlan);
  if (agency) return monthOf(agency, agency.numbers?.privateListings ?? ENTERPRISE_TIER_LIMITS.PRIVATE_LISTINGS, now);
  const buyer = plans.find(isBuyer);
  return { type: 'online', limit: Math.max(buyer?.numbers?.listingsLimit ?? 0, freeListings), counts: 'all' };
};

/** What a member's own Pro adds to the total of their agency. */
export const agencyShare = (plans: readonly HeldPlan[], now = new Date()): AmountRule | null => {
  const pro = ownPro(plans);
  if (!pro) return null;
  if (!isMonthly(pro)) return yearOf(pro, now);
  const limit = pro.numbers?.agencyListings ?? PRO_TIER_LIMITS.MONTHLY.AGENCY_LISTINGS;
  return { type: 'amount', kind: 'month_share', planId: pro.id, limit, ...currentPeriod(pro, 'monthly', now) };
};

/** The agency's own listings for the year that runs now. */
export const agencyOwnRule = (membership: Pick<Membership, 'agencyId' | 'startDate' | 'expiresAt' | 'numbers'>, now = new Date()): AmountRule => ({
  type: 'amount', kind: 'agency_year', planId: membership.agencyId,
  limit: membership.numbers?.listingsLimit ?? ENTERPRISE_TIER_LIMITS.LISTINGS,
  ...currentPeriod({ startDate: membership.startDate, expirationDate: membership.expiresAt }, 'yearly', now),
});
