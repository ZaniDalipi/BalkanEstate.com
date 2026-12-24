/**
 * Feature matching against a real MongoDB — the regex engine there, not
 * JavaScript's, decides whether accents, case and Greek/Cyrillic text match.
 * Plain documents in a scratch collection; the clauses only read the fields.
 */

import mongoose from 'mongoose';
import { buildFeatureMatchClauses, parseFeatureMatchRequest } from '../modules/properties/domain/featureMatch';

const collection = () => mongoose.connection.collection('feature_match_probe');

const match = async (query: Record<string, unknown>): Promise<string[]> => {
  const docs = await collection()
    .find({ $and: buildFeatureMatchClauses(parseFeatureMatchRequest(query)) })
    .toArray();
  return docs.map((d) => String(d.key)).sort();
};

beforeEach(async () => {
  await collection().insertMany([
    { key: 'sq-description', amenities: [], description: 'Apartament me ngrohje në dyshemë dhe pamje panoramike.' },
    { key: 'en-tag', amenities: ['Underfloor heating'], description: '' },
    { key: 'el-title', title: 'ΔΙΑΜΕΡΙΣΜΑ ΜΕ ΠΑΝΟΡΑΜΙΚΗ ΘΕΑ', amenities: [] },
    { key: 'mk-special', specialFeatures: ['Подно греење'], amenities: [] },
    { key: 'nothing', amenities: ['sauna'], description: 'Sea view.' },
    { key: 'lift-box', hasElevator: true, amenities: [] },
    { key: 'lift-text', description: 'Zgrada ima lift.', amenities: [] },
    { key: 'lift-said-no', hasElevator: false, description: 'Nema lift.', amenities: [] },
    { key: 'lift-said-no-but-tagged', hasElevator: false, amenities: ['Ashensor'] },
  ]);
});

it('finds a feature in any language and any field, ignoring accents and case', async () => {
  expect(await match({
    features: 'floor heating|underfloor heating|ngrohje ne dysheme|подно греење',
  })).toEqual(['en-tag', 'mk-special', 'sq-description']);
});

it('finds Greek written in capitals without accents', async () => {
  expect(await match({ features: 'panoramic view|pamje panoramike|πανοραμική θέα' }))
    .toEqual(['el-title', 'sq-description']);
});

it('requires every feature', async () => {
  expect(await match({ features: ['floor heating|ngrohje në dysheme', 'panoramic view|pamje panoramike'] }))
    .toEqual(['sq-description']);
});

it('reads a yes/no feature from the box, a tag or the text — the text only if the seller did not say no', async () => {
  expect(await match({ flags: 'hasElevator' })).toEqual(['lift-box', 'lift-said-no-but-tagged', 'lift-text']);
});

describe('balconies, terraces and basements', () => {
  beforeEach(async () => {
    await collection().deleteMany({});
    await collection().insertMany([
      { key: 'balcony-box', hasBalcony: true, amenities: [] },
      { key: 'balcony-counted', balconies: 2, amenities: [] },
      { key: 'balcony-text', description: 'Stan sa dva balkona.', amenities: [] },
      { key: 'terrace-counted', terraces: 1, amenities: [] },
      { key: 'terrace-text', description: 'Apartament me tarracë të madhe.', terraces: 0, amenities: [] },
      { key: 'terrace-el', title: 'Διαμέρισμα με βεράντα', amenities: [] },
      { key: 'basement-counted', basementRooms: 2, amenities: [] },
      { key: 'basement-text', description: 'Kuća sa podrumom i garažom.', basementRooms: 0, amenities: [] },
      { key: 'basement-mk', description: 'Куќа со подрум.', amenities: [] },
      { key: 'old-listing', description: 'Nice flat near the centre.', amenities: [] },
    ]);
  });

  it('finds a balcony ticked, counted or written, and no longer takes a terrace for one', async () => {
    expect(await match({ flags: 'hasBalcony' })).toEqual(['balcony-box', 'balcony-counted', 'balcony-text']);
  });

  it('finds a terrace counted or written, in Albanian or Greek, even where the count says 0', async () => {
    expect(await match({ flags: 'hasTerrace' })).toEqual(['terrace-counted', 'terrace-el', 'terrace-text']);
  });

  it('finds a basement counted or written', async () => {
    expect(await match({ flags: 'hasBasement' })).toEqual(['basement-counted', 'basement-mk', 'basement-text']);
  });

  it('requires both when both are asked for', async () => {
    await collection().insertOne({ key: 'both', terraces: 1, basementRooms: 1, amenities: [] });
    expect(await match({ flags: 'hasTerrace,hasBasement' })).toEqual(['both']);
  });
});
