import type { AmountRule, OnlineRule } from './listingPlan';

/** Why a listing cannot go online, as the API answers it: what the limit is, and what would help. */
export interface ListingRefusal { message: string; code: string; details: RefusalDetails }

/** What the person can do about it; the screen turns it into a button. */
export type RefusalHelp = 'buy_pro' | 'request_more' | 'wait' | 'post_private';

export interface RefusalDetails extends Record<string, unknown> { help: RefusalHelp }

const refusal = (code: string, message: string, details: RefusalDetails): ListingRefusal => ({ code, message, details });
const day = (date: Date): string => date.toISOString().slice(0, 10);

export const amountUsedUp = (rule: AmountRule, limit: number, tier: string): ListingRefusal => (rule.kind === 'year'
  ? refusal('YEARLY_LISTING_LIMIT_REACHED', `You have used all ${limit} listings of your plan for this year. You can request more, or post again from ${day(rule.until)}.`,
    { limit, used: limit, renewsAt: rule.until, help: 'request_more', tier })
  : refusal('MONTHLY_LISTING_LIMIT_REACHED', `You have used all ${limit} of your listings for this month. New ones start on ${day(rule.until)}.`,
    { limit, used: limit, renewsAt: rule.until, help: 'wait', tier, created: limit, monthlyAllowance: limit }));

export const onlineFull = (rule: OnlineRule, online: number): ListingRefusal => refusal(
  'FREE_LISTING_LIMIT_REACHED',
  rule.counts === 'private'
    ? `Without a plan of your own you can have ${rule.limit} private listings online. Get Pro to post more.`
    : `You can have ${rule.limit} listings online. Upgrade to Pro to post more, or take one offline first.`,
  { limit: rule.limit, current: online, upgradeAvailable: true, help: 'buy_pro', tier: 'free' },
);

export const agencyTotalUsedUp = (limit: number, renewsAt: Date): ListingRefusal => refusal(
  'AGENCY_LISTING_LIMIT_REACHED',
  `Your agency has used all ${limit} of its listings for this year. You can still post as a private seller, or ask for more.`,
  { limit, used: limit, renewsAt, help: 'post_private' },
);

export const agencyPlanEnded = (): ListingRefusal => refusal(
  'AGENCY_PLAN_ENDED', "Your agency's plan has ended, so nobody can post for the agency until it is renewed. You can still post as a private seller.",
  { help: 'post_private' },
);
