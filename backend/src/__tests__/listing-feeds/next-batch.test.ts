/**
 * "Fetch 25", then "Fetch 100" with "skip listings I already have": the
 * second fetch continues after the first 25, whether they were imported or not.
 */

import { Types } from 'mongoose';
import ListingSource from '../../modules/property-feeds/infrastructure/models/ListingSource';
import { fetchedListingKeys, rememberFetched } from '../../modules/property-feeds/infrastructure/feedResume/fetchedListings';
import { knownListingIds } from '../../modules/property-feeds/application/knownListingIds';

describe('fetchedListingKeys', () => {
  it('knows a listing by its id and its page', () => {
    expect(fetchedListingKeys([
      { rawId: 'a', sourceUrl: 'https://x.example/a' },
      { rawId: 'https://x.example/b', sourceUrl: 'https://x.example/b' },
      { rawId: 'c' },
    ])).toEqual(['a', 'https://x.example/a', 'https://x.example/b', 'c']);
  });
});

describe('the next batch', () => {
  it('skips the listings earlier fetches brought, imported or not', async () => {
    const source = await ListingSource.create({
      userId: new Types.ObjectId(), name: 'eurovilla', slug: 'eurovilla-next-batch',
      baseUrl: 'https://x.example', adapterType: 'jsonLd',
    });
    const first = Array.from({ length: 25 }, (_, i) => ({ rawId: `https://x.example/${i + 1}`, sourceUrl: `https://x.example/${i + 1}` }));
    await rememberFetched(source._id, first);
    await rememberFetched(source._id, [first[0], { rawId: 'id-26', sourceUrl: 'https://x.example/26' }]);

    const known = await knownListingIds(source);
    expect(known.has('https://x.example/1')).toBe(true);
    expect(known.has('https://x.example/25')).toBe(true);
    expect(known.has('id-26')).toBe(true);
    expect(known.has('https://x.example/27')).toBe(false);
    expect(known.size).toBe(27);
  });

  it('does not load the remembered listings with the feed', async () => {
    const source = await ListingSource.create({
      userId: new Types.ObjectId(), name: 'quiet', slug: 'quiet-next-batch',
      baseUrl: 'https://y.example', adapterType: 'jsonLd',
    });
    await rememberFetched(source._id, [{ rawId: 'a' }]);
    const plain = await ListingSource.findById(source._id).lean();
    expect(plain?.fetchedListingKeys).toBeUndefined();
  });
});
