import type { IListingSource } from '../../modules/property-feeds/infrastructure/models/ListingSource';
import Property from '../../modules/properties/infrastructure/models/Property';
import User from '../../modules/users/infrastructure/models/User';
import { typeSafeUpdate } from '../../shared/listing/typeAttributes';
import { nonResidentialTypeIn } from '../../modules/property-feeds/domain/attributes/nonResidentialType';
import { normalize } from '../../modules/property-feeds/application/listingNormalizerService';
import { propertyTypeFromText, resolvePropertyType } from '../../modules/property-feeds/domain/feedFields/listingKind';

/**
 * Garages and business premises used to be imported as 'other', which keeps
 * every attribute: an imported garage could advertise a terrace and never
 * showed up under parking. They now get their own types — without taking a
 * flat "with garage" or "in a business building" for one.
 */

describe('nonResidentialTypeIn', () => {
  it.each([
    ['Garaža 15 m2', 'parking'], ['Garaže', 'parking'], ['Parkirno mjesto', 'parking'],
    ['Garazh në qendër', 'parking'], ['Гаража', 'parking'], ['Паркомясто', 'parking'],
    ['Γκαράζ', 'parking'], ['Θέση στάθμευσης', 'parking'], ['Loc de parcare', 'parking'],
    ['Tiefgarage Stellplatz', 'parking'],
    ['Poslovni prostor', 'commercial'], ['Lokal u centru', 'commercial'], ['Kancelarija', 'commercial'],
    ['Dyqan', 'commercial'], ['Zyrë me qira', 'commercial'], ['Деловен простор', 'commercial'],
    ['Офис', 'commercial'], ['Κατάστημα', 'commercial'], ['Spațiu comercial', 'commercial'],
    ['Office space', 'commercial'], ['Magacin', 'commercial'],
  ] as const)('reads "%s" as %s', (text, type) => {
    expect(nonResidentialTypeIn(text)).toBe(type);
  });

  it('lets the first word decide', () => {
    expect(nonResidentialTypeIn('Poslovni prostor sa garažom')).toBe('commercial');
    expect(nonResidentialTypeIn('Garaža u poslovnoj zgradi')).toBe('parking');
  });

  it('does not match a word that only begins like a short one', () => {
    expect(nonResidentialTypeIn('Atraktivan lokalitet')).toBeUndefined();
    expect(nonResidentialTypeIn('Featured listing')).toBeUndefined();
  });
});

describe('propertyTypeFromText', () => {
  it.each([
    ['Garaža 15 m2, Novi Beograd', 'parking'],
    ['Poslovni prostor 80 m2', 'commercial'],
    ['Stan sa garažom', 'apartment'],
    ['Novogradnja, garaža, stan 65m2', 'apartment'],
    ['Kuća i poslovni prostor', 'house'],
    ['Plac 600 m2 pored magacina', 'land'],
  ] as const)('reads "%s" as %s', (title, type) => {
    expect(propertyTypeFromText(title)).toBe(type);
  });
});

describe('resolvePropertyType', () => {
  it.each([
    ['Garaže', 'parking'],
    ['Parking place', 'parking'],
    ['Poslovni prostori>Lokali', 'commercial'],
    ['Commercial', 'commercial'],
    ['Stan sa garažom', 'apartment'],
    ['Eigentumswohnung', 'apartment'],
  ] as const)('reads the category "%s" as %s', (category, type) => {
    expect(resolvePropertyType({ propertyType: category })).toBe(type);
  });
});

describe('typeSafeUpdate', () => {
  it('drops and unsets what the type does not have', () => {
    const update = typeSafeUpdate('parking', { price: 1, beds: 2, terraces: 1, parking: 1 });
    expect(update.$set).toEqual({ price: 1, parking: 1 });
    expect(update.$unset).toHaveProperty('beds', '');
    expect(update.$unset).toHaveProperty('terraces', '');
    expect(update.$unset).not.toHaveProperty('parking');
  });

  it('unsets nothing on a type that keeps everything', () => {
    expect(typeSafeUpdate('other', { beds: 2 })).toEqual({ $set: { beds: 2 } });
  });
});

describe('importing', () => {
  const source = {
    slug: 'test-feed', baseUrl: 'https://example.rs', fieldMap: { title: 'title', description: 'description' },
  } as unknown as IListingSource;
  const record = (fields: Record<string, unknown>) => ({
    id: 'G-1',
    url: 'https://example.rs/oglas/1',
    raw: { price: '15000', city: 'Beograd', country: 'Serbia', lat: 44.81, lng: 20.46, ...fields },
  });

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

  it('files a garage as parking, without rooms or a terrace', async () => {
    const property = await normalize(
      record({ title: 'Garaža 15 m2', beds: '2', terasa: 'Da', description: 'Garaža, 2 parking mjesta.' }),
      source,
    );
    expect(property.propertyType).toBe('parking');
    expect(property.parking).toBe(2);
    expect(property).not.toHaveProperty('beds');
    expect(property).not.toHaveProperty('terraces');
  });

  it('files business premises as commercial, keeping a terrace', async () => {
    const property = await normalize(
      record({ title: 'Poslovni prostor 80 m2', terasa: '25 m2', balkon: '1' }),
      source,
    );
    expect(property.propertyType).toBe('commercial');
    expect(property).toMatchObject({ terraces: 1, terraceArea: 25 });
    expect(property).not.toHaveProperty('balconies');
    expect(property).not.toHaveProperty('hasBalcony');
  });

  it('clears the old type\'s rooms when a garage once filed as "other" is imported again', async () => {
    const filter = { source: 'test-feed', sourceListingId: 'G-1' };
    await Property.collection.insertOne({
      ...filter, title: 'Garaža', propertyType: 'other', beds: 2, baths: 1, terraces: 1, parking: 1,
    });

    const normalized = await normalize(record({ title: 'Garaža 15 m2' }), source);
    await Property.findOneAndUpdate(filter, typeSafeUpdate(normalized.propertyType, { ...normalized }));

    const stored = await Property.collection.findOne(filter);
    expect(stored).toMatchObject({ propertyType: 'parking' });
    expect(stored).not.toHaveProperty('beds');
    expect(stored).not.toHaveProperty('baths');
    expect(stored).not.toHaveProperty('terraces');
  });
});
