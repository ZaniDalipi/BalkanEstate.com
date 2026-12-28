import type { Hiding } from './plan';

export interface OwnListing { id: string; status: string; createdAsRole?: string }

const ONLINE = ['active', 'pending'];

/** The listings somebody can choose from: online, and only private ones when the agency's stay online anyway. */
export const listingsToChooseFrom = <T extends OwnListing>(listings: readonly T[], { counts }: Pick<Hiding, 'counts'>): T[] =>
  listings.filter(({ status, createdAsRole }) => ONLINE.includes(status) && (counts === 'all' || createdAsRole !== 'agent'));

/** Adds or removes one; a full choice takes no more. */
export const toggleKept = (chosen: readonly string[], id: string, limit: number): string[] => {
  if (chosen.includes(id)) return chosen.filter((one) => one !== id);
  return chosen.length < limit ? [...chosen, id] : [...chosen];
};
