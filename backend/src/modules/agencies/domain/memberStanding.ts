import type { HeldPlan } from '../../billing/domain/listingPlan';
import { codePlan, ownPro } from '../../billing/domain/listingPlan';

/** Why somebody is in an agency: what they pay, what the agency gives, or nothing for now. */
export type Standing = 'owner' | 'pro' | 'code' | 'seat' | 'waiting';

export interface MemberFacts {
  isOwner: boolean;
  plans: readonly HeldPlan[];
  seat?: Date;
}

export const standingOf = ({ isOwner, plans, seat }: MemberFacts): Standing => {
  if (isOwner) return 'owner';
  if (ownPro(plans)) return 'pro';
  if (codePlan(plans)) return 'code';
  return seat ? 'seat' : 'waiting';
};

/** Whole days until a date, the running one included; none once it passed. */
export const daysLeft = (until: Date | undefined, now = new Date()): number | null =>
  (until ? Math.max(0, Math.ceil((new Date(until).getTime() - now.getTime()) / 86_400_000)) : null);
