import Property from '../models/Property';
import ImportedListingDraft from '../models/ImportedListingDraft';
import type { IListingSource } from '../models/ListingSource';

/**
 * Every listing of `source` the owner already has: published properties and
 * listings waiting in (or decided in) the import review. Ids and page URLs
 * both, since the adapters know a listing by either before reading it.
 */
export const knownListingIds = async (source: IListingSource): Promise<Set<string>> => {
  const [properties, drafts] = await Promise.all([
    Property.find({ source: source.slug }).select('sourceListingId sourceUrl').lean(),
    ImportedListingDraft.find({ source: source._id }).select('sourceListingId').lean(),
  ]);
  const known = new Set<string>();
  for (const p of properties) {
    if (typeof p.sourceListingId === 'string') known.add(p.sourceListingId);
    if (typeof p.sourceUrl === 'string') known.add(p.sourceUrl);
  }
  for (const d of drafts) known.add(d.sourceListingId);
  return known;
};
