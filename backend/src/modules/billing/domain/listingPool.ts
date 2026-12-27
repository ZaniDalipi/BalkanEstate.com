import type { AmountKind } from './listingPlan';

/** The listings an agency may still post, as a list of amounts with who brought them. */

export interface PoolAmount {
  id: string;
  kind: AmountKind;
  /** The member who brought it; null is the agency's own. */
  broughtBy: string | null;
  limit: number;
  extra: number;
  used: number;
  /** Used by its holder outside the agency, before they joined: not part of the total. */
  usedOutside: number;
  until: Date;
}

export interface PoolTotal { limit: number; used: number; left: number }

export const leftOf = ({ limit, extra, used }: Pick<PoolAmount, 'limit' | 'extra' | 'used'>): number => Math.max(0, limit + extra - used);

/** What ends first is used first; of two that end together, the one a member brought. */
export const useOrder = <T extends Pick<PoolAmount, 'until' | 'broughtBy'>>(amounts: readonly T[]): T[] =>
  [...amounts].sort((a, b) => a.until.getTime() - b.until.getTime() || Number(a.broughtBy === null) - Number(b.broughtBy === null));

export const poolTotal = (amounts: readonly PoolAmount[]): PoolTotal =>
  amounts.reduce<PoolTotal>((sum, amount) => {
    const limit = Math.max(0, amount.limit + amount.extra - amount.usedOutside);
    const left = leftOf(amount);
    return { limit: sum.limit + limit, used: sum.used + limit - left, left: sum.left + left };
  }, { limit: 0, used: 0, left: 0 });

/**
 * Settling when Pro yearly leaves: they take their amount minus what they
 * posted for the agency themselves. So the posts of others move off their
 * amount, and their own posts, booked elsewhere, move onto it as far as it has room.
 */
export const settlement = (input: { limit: number; extra: number; used: number; byOthers: number; ownElsewhere: number }) => {
  const usedByThemselves = input.used - input.byOthers;
  const room = Math.max(0, input.limit + input.extra - usedByThemselves);
  return { moveOut: input.byOthers, moveIn: Math.min(input.ownElsewhere, room) };
};
