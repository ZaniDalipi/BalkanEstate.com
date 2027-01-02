import { isUsedUp, sideOf, type MyPlan, type PostingRole } from './plan';

/** Why a listing cannot be posted, with the server's codes. Known before sending from the plan, or read from its answer. */
export const REFUSAL_CODES = [
  'FREE_LISTING_LIMIT_REACHED', 'MONTHLY_LISTING_LIMIT_REACHED', 'YEARLY_LISTING_LIMIT_REACHED', 'AGENCY_LISTING_LIMIT_REACHED', 'AGENCY_PLAN_ENDED',
] as const;
export type RefusalCode = typeof REFUSAL_CODES[number];

export interface ListingRefusal { code: RefusalCode; limit: number; renewsAt: string | null }

/** What helps, the best first. */
export type RefusalAction = 'get_pro' | 'request_more' | 'post_private' | 'my_listings';

const OWN_CODES = { online: 'FREE_LISTING_LIMIT_REACHED', month: 'MONTHLY_LISTING_LIMIT_REACHED', year: 'YEARLY_LISTING_LIMIT_REACHED' } as const;

/** The refusal the server would give, or null when there is room. */
export const refusalFor = (plan: MyPlan, role: PostingRole): ListingRefusal | null => {
  const side = sideOf(plan, role);
  if (!isUsedUp(side)) return null;
  const { limit, renewsAt } = side.amount;
  if (side.of === 'own') return { code: OWN_CODES[side.amount.per], limit, renewsAt };
  return { code: side.amount.runs ? 'AGENCY_LISTING_LIMIT_REACHED' : 'AGENCY_PLAN_ENDED', limit, renewsAt };
};

const record = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? value as Record<string, unknown> : {});

export const isRefusalCode = (code: unknown): code is RefusalCode => REFUSAL_CODES.some((one) => one === code);

/** The refusal in an error from the API, or null when it failed for another reason. Imports name it in `limitCode`. */
export const refusalFrom = (error: unknown): ListingRefusal | null => {
  const { code, details } = record(error);
  const { limit, renewsAt, limitCode } = record(details);
  const known = REFUSAL_CODES.find((one) => one === code || one === limitCode);
  if (!known) return null;
  return { code: known, limit: typeof limit === 'number' ? limit : 0, renewsAt: typeof renewsAt === 'string' ? renewsAt : null };
};

const ACTIONS: Record<RefusalCode, readonly RefusalAction[]> = {
  FREE_LISTING_LIMIT_REACHED: ['get_pro', 'request_more', 'my_listings'],
  MONTHLY_LISTING_LIMIT_REACHED: ['get_pro', 'request_more', 'my_listings'],
  YEARLY_LISTING_LIMIT_REACHED: ['request_more', 'my_listings'],
  AGENCY_LISTING_LIMIT_REACHED: ['post_private', 'my_listings'],
  AGENCY_PLAN_ENDED: ['post_private', 'my_listings'],
};
export const actionsFor = ({ code }: ListingRefusal): readonly RefusalAction[] => ACTIONS[code];
