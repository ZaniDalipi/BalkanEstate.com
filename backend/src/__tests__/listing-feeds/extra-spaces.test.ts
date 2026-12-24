import type { IListingSource } from '../../modules/property-feeds/infrastructure/models/ListingSource';
import User from '../../modules/users/infrastructure/models/User';
import { fieldForFeedKey, fieldForLabel } from '../../modules/property-feeds/domain/attributes/labelMap';
import { fillFromRecordAttributes } from '../../modules/property-feeds/domain/attributes/recordAttributes';
import {
  extractSpaceFromText,
  parseSpaceValue,
  readExtraSpaces,
} from '../../modules/property-feeds/domain/attributes/extraSpaces';
import { enrichFromDetailHtml } from '../../modules/property-feeds/application/listingHtmlEnricher';
import { normalize } from '../../modules/property-feeds/application/listingNormalizerService';

/**
 * Imported listings state balconies, terraces and basements as labelled
 * details, feed fields or a line in the description, in every language the
 * sources publish in. Each must land on the same Property fields a seller's
 * own listing uses.
 */

describe('the label dictionary', () => {
  it.each([
    ['Balkon', 'balcony'], ['Lođa', 'balcony'], ['Ballkon', 'balcony'], ['Балкон', 'balcony'],
    ['Μπαλκόνι', 'balcony'], ['Balcon', 'balcony'], ['Balconies', 'balcony'],
    ['Terasa', 'terrace'], ['Tarracë', 'terrace'], ['Тераса', 'terrace'], ['Βεράντα', 'terrace'],
    ['Terasă', 'terrace'], ['Terrace', 'terrace'], ['Dachterrasse', 'terrace'],
    ['Podrum', 'basement'], ['Bodrum', 'basement'], ['Подрум', 'basement'], ['Мазе', 'basement'],
    ['Υπόγειο', 'basement'], ['Pivniță', 'basement'], ['Basement', 'basement'], ['Keller', 'basement'],
    ['Balkon/Lođa/Terasa', 'outdoorSpaces'],
    ['Površina terase', 'terraceArea'], ['Površina balkona', 'balconyArea'],
    ['Površina podruma', 'basementArea'], ['Površina garaže', 'parkingArea'],
  ])('reads the label "%s" as %s', (label, field) => {
    expect(fieldForLabel(label)).toBe(field);
  });

  it('reads feed keys in their usual styles', () => {
    expect(fieldForFeedKey('num_balconies')).toBe('balcony');
    expect(fieldForFeedKey('terrace_area')).toBe('terraceArea');
    expect(fieldForFeedKey('basementArea')).toBe('basementArea');
  });
});

describe('parseSpaceValue', () => {
  it.each([
    ['Da', { present: true }],
    ['Yes', { present: true }],
    ['Po', { present: true }],
    ['2', { present: true, count: 2 }],
    ['6 m²', { present: true, area: 6 }],
    ['6,5m2', { present: true, area: 6.5 }],
    ['2 (12 m²)', { present: true, count: 2, area: 12 }],
    ['2 x 6 m2', { present: true, count: 2, area: 12 }],
    ['Ne', { present: false }],
    ['Nema', { present: false }],
    ['0', { present: false }],
  ])('reads "%s"', (value, expected) => {
    expect(parseSpaceValue(value)).toEqual(expected);
  });

  it('reads a value that just names the space as having one', () => {
    expect(parseSpaceValue('Lođa', 'balcony')).toEqual({ present: true });
  });

  it('does not take "0.5 m²" for a "no"', () => {
    expect(parseSpaceValue('0.5 m²')).toEqual({ present: true, area: 0.5 });
  });

  it('leaves a large unitless number unread rather than guess what it is', () => {
    expect(parseSpaceValue('25')).toBeUndefined();
  });

  it('leaves text it does not understand unread', () => {
    expect(parseSpaceValue('pogled na more')).toBeUndefined();
  });
});

describe('extractSpaceFromText', () => {
  it.each([
    ['Stan ima 2 balkona i pogled na more.', 'balcony', { count: 2 }],
    ['Prostrana terasa od 20 m2 sa pogledom.', 'terrace', { area: 20 }],
    ['Uz stan ide podrum (5,5 m²).', 'basement', { area: 5.5 }],
    ['Bright flat with a terrace of 30 sqm.', 'terrace', { area: 30 }],
    ['Апартамент с тераса 12 м2.', 'terrace', { area: 12 }],
    ['Banesë me 2 ballkone.', 'balcony', { count: 2 }],
    ['20 m² of terrace overlooking the bay.', 'terrace', { area: 20 }],
  ] as const)('reads "%s"', (text, kind, expected) => {
    expect(extractSpaceFromText(text, kind)).toEqual(expected);
  });

  it('does not take the flat\'s size for the terrace\'s', () => {
    expect(extractSpaceFromText('Stan 54 m2 terasa, Budva', 'terrace')).toEqual({});
  });

  it('takes nothing from a bare mention', () => {
    expect(extractSpaceFromText('Pogled sa terase susjeda.', 'terrace')).toEqual({});
  });

  it('does not take a floor number for a count of terraces', () => {
    expect(extractSpaceFromText('Kat 7 terasa', 'terrace')).toEqual({});
  });
});

describe('readExtraSpaces', () => {
  it('prefers what the record states, and fills the rest from the description', () => {
    const spaces = readExtraSpaces({ balconies: 2, terraces: 'Da' }, 'Terasa od 18 m2. Podrum 6 m2.');
    expect(spaces).toEqual({ balconies: 2, terraces: 1, terraceArea: 18, basementRooms: 1, basementArea: 6 });
  });

  it('trusts the record\'s "no" over the description', () => {
    expect(readExtraSpaces({ terraces: 0 }, 'terasa od 18 m2')).toEqual({});
  });

  it('reads the parking area', () => {
    expect(readExtraSpaces({ parkingArea: '14 m²' }, '')).toEqual({ parkingArea: 14 });
  });
});

describe('a detail page', () => {
  const html = `
    <dl>
      <dt>Balkon</dt><dd>2 (9 m²)</dd>
      <dt>Terasa</dt><dd>Ne</dd>
      <dt>Podrum</dt><dd>Da</dd>
      <dt>Površina podruma</dt><dd>12 m²</dd>
      <dt>Površina garaže</dt><dd>15 m2</dd>
    </dl>`;

  it('fills the spaces from its labelled details', () => {
    const target = enrichFromDetailHtml(html, 'https://example.ba/oglas/1', {});
    expect(target).toMatchObject({
      balconies: 2, balconyArea: 9, terraces: 0, basementRooms: 1, basementArea: 12, parkingArea: 15,
    });
  });

  it('reads a combined "Balkon/Lođa/Terasa" detail', () => {
    const target = enrichFromDetailHtml(
      '<table><tr><td>Balkon/Lođa/Terasa</td><td>Balkon, Terasa</td></tr></table>',
      'https://example.hr/oglas/2',
      {},
    );
    expect(target).toMatchObject({ balconies: 1, terraces: 1 });
  });
});

describe('a feed record', () => {
  it('fills the spaces from keys named in any style', () => {
    const out = fillFromRecordAttributes(
      { title: 'Stan', num_balconies: 1, terrace_area: '22.5', basement: true },
      {},
    );
    expect(out).toMatchObject({ balconies: 1, terraceArea: 22.5, basementRooms: 1 });
  });
});

describe('normalize', () => {
  // Imported listings are filed under the system's external-seller account.
  // The shared setup empties every collection after each test.
  beforeEach(async () => {
    await User.create({
      email: process.env.EXTERNAL_SELLER_EMAIL || 'external@balkanestateai.com',
      name: 'External listings',
      password: 'not-a-real-password-hash',
      role: 'private_seller',
      availableRoles: ['private_seller'],
      activeRole: 'private_seller',
      primaryRole: 'private_seller',
      isEmailVerified: true,
    });
  });

  const source = {
    slug: 'test-feed', baseUrl: 'https://example.ba', fieldMap: { title: 'title', description: 'description' },
  } as unknown as IListingSource;
  const record = (fields: Record<string, unknown>) => ({
    id: 'L-1',
    url: 'https://example.ba/oglas/1',
    raw: { price: '150000', city: 'Sarajevo', country: 'Bosnia and Herzegovina', lat: 43.85, lng: 18.41, ...fields },
  });

  it('stores an apartment\'s balconies, terrace and basement, and flags the balcony', async () => {
    const property = await normalize(
      record({
        title: 'Stan 85 m2', propertyType: 'apartment', beds: '3',
        balkon: '2 x 4 m2', terasa: 'Da', podrum: '1',
        description: 'Terasa od 20 m2.',
      }),
      source,
    );
    expect(property).toMatchObject({
      balconies: 2, balconyArea: 8, terraces: 1, terraceArea: 20, basementRooms: 1, hasBalcony: true,
    });
  });

  it('drops them from a listing type that has none', async () => {
    const property = await normalize(
      record({ title: 'Plac 600 m2', propertyType: 'zemljište', terasa: 'Da', podrum: '1', balkon: '2' }),
      source,
    );
    expect(property).not.toHaveProperty('terraces');
    expect(property).not.toHaveProperty('basementRooms');
    expect(property).not.toHaveProperty('hasBalcony');
  });
});
