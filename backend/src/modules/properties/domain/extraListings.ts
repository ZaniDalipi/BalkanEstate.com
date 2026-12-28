/** What happens to listings above the free number once a plan has been over for a while. */

export const HIDE_AFTER_DAYS = 30;

const DAY = 86_400_000;

export const hideDate = (planEndedAt: Date): Date => new Date(planEndedAt.getTime() + HIDE_AFTER_DAYS * DAY);

export interface OnlineListing { _id: unknown; createdAt?: Date }

/** The ones the person chose stay, then the newest, up to the number they may have; the rest is returned. */
export const extraListings = <T extends OnlineListing>(online: readonly T[], keep: readonly unknown[], limit: number): T[] => {
  const chosen = new Set(keep.map(String));
  const rank = ({ _id }: T): number => (chosen.has(String(_id)) ? 0 : 1);
  return [...online].sort((a, b) => rank(a) - rank(b) || Number(b.createdAt ?? 0) - Number(a.createdAt ?? 0)).slice(limit);
};
