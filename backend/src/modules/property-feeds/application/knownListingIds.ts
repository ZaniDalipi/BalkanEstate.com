import { Property } from '../../properties/models';
import ImportedListingDraft from '../infrastructure/models/ImportedListingDraft';
import type { IListingSource } from '../infrastructure/models/ListingSource';
import { previouslyFetched } from '../infrastructure/feedResume/fetchedListings';

/**
 * Every listing of `source` the owner already has: published properties,
 * listings waiting in (or decided in) the import review, and listings an
 * earlier fetch brought but the owner didn't import — so the next batch
 * continues after the last one. Ids and page URLs both, since the adapters
 * know a listing by either before reading it.
 */
export const knownListingIds = async (source: IListingSource): Promise<Set<string>> => {
  const [properties, drafts, fetched] = await Promise.all([
    Property.find({ source: source.slug }).select('sourceListingId sourceUrl').lean(),
    ImportedListingDraft.find({ source: source._id }).select('sourceListingId').lean(),
    previouslyFetched(source._id),
  ]);
  const known = new Set<string>(fetched);
  for (const p of properties) {
    if (typeof p.sourceListingId === 'string') known.add(p.sourceListingId);
    if (typeof p.sourceUrl === 'string') known.add(p.sourceUrl);
  }
  for (const d of drafts) known.add(d.sourceListingId);
  return known;
};
