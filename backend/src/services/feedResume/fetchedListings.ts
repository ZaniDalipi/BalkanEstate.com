import ListingSource from '../../models/ListingSource';
import type { Types } from 'mongoose';

/** A listing as a fetch for review returned it: its id, and its page when known. */
export interface FetchedListing {
  rawId: string;
  sourceUrl?: string;
}

/** The keys a fetched listing is known by: its id and its page URL. */
export const fetchedListingKeys = (items: readonly FetchedListing[]): string[] => {
  const keys = new Set<string>();
  for (const item of items) {
    if (item.rawId) keys.add(item.rawId);
    if (item.sourceUrl) keys.add(item.sourceUrl);
  }
  return Array.from(keys);
};

/**
 * Remember the listings a finished fetch brought, so the next batch with
 * "skip listings I already have" continues after them: a batch of 25, then
 * of 100 brings listings 26–125, and so on.
 */
export const rememberFetched = async (sourceId: Types.ObjectId | string, items: readonly FetchedListing[]): Promise<void> => {
  const keys = fetchedListingKeys(items);
  if (!keys.length) return;
  await ListingSource.updateOne({ _id: sourceId }, { $addToSet: { fetchedListingKeys: { $each: keys } } });
};

/** The listings earlier fetches of this source brought for review. */
export const previouslyFetched = async (sourceId: Types.ObjectId | string): Promise<string[]> => {
  const doc = await ListingSource.findById(sourceId).select('+fetchedListingKeys').lean();
  return doc?.fetchedListingKeys ?? [];
};
