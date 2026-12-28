export const MOST_LISTINGS = 100_000;

export interface ListingChangeForm { add: string; used: string; reason: string; tell: boolean }
export const EMPTY_LISTING_CHANGE: ListingChangeForm = { add: '', used: '', reason: '', tell: true };

export type ListingChangeProblem = 'nothing' | 'add' | 'used';
export type ReadListingChange =
  | { ok: true; value: { add?: number; used?: number; reason?: string; tell: boolean } }
  | { ok: false; problem: ListingChangeProblem };

const whole = (raw: string, min: number): number | null => {
  const value = Number(raw);
  return Number.isInteger(value) && value >= min && value <= MOST_LISTINGS ? value : null;
};

/** What staff typed: how many to add (or take back), and how many are used. Empty means unchanged. */
export const readListingChange = ({ add, used, reason, tell }: ListingChangeForm): ReadListingChange => {
  const added = add.trim() ? whole(add, -MOST_LISTINGS) : 0;
  const counted = used.trim() ? whole(used, 0) : undefined;
  if (added === null) return { ok: false, problem: 'add' };
  if (counted === null) return { ok: false, problem: 'used' };
  if (added === 0 && counted === undefined) return { ok: false, problem: 'nothing' };
  return { ok: true, value: { ...(added ? { add: added } : {}), ...(counted === undefined ? {} : { used: counted }), ...(reason.trim() ? { reason: reason.trim() } : {}), tell } };
};
