import request from 'supertest';
import { residenceCardFacts, type CardListing } from '../../modules/residences/application/residenceCardFacts';
import Property from '../../modules/properties/infrastructure/models/Property';
import DevelopmentUnit from '../../modules/residences/infrastructure/models/DevelopmentUnit';
import { buildApp, linkListing, makeListing, setupDevelopment } from './helpers/explorerHarness';

const unit = (o: Record<string, unknown> = {}) => ({ developmentId: 'd', unitType: 'apartment', availability: 'available', ...o });

describe('residenceCardFacts', () => {
  it('counts a unit whose listing sold as not available', () => {
    const listings = new Map<string, CardListing>([['l1', { status: 'sold', listingType: 'sale', price: 1 }]]);
    expect(residenceCardFacts([unit({ listingIds: ['l1'] }), unit()], listings).available).toBe(1);
  });

  it('prices from the linked sale listing, else the unit\'s own public price; never a rent', () => {
    const listings = new Map<string, CardListing>([
      ['sale', { status: 'active', listingType: 'sale', price: 90000 }],
      ['rent', { status: 'active', listingType: 'rent', price: 500 }],
    ]);
    const facts = residenceCardFacts(
      [
        unit({ listingIds: ['sale'], primaryListingId: 'sale', price: 200000, priceVisibility: 'on_request' }),
        unit({ listingIds: ['rent'], price: 150000 }),
        unit({ price: 50000, priceVisibility: 'on_request' }),
      ],
      listings
    );
    expect(facts.priceFrom).toBe(90000);
  });

  it('gives no price for a unit whose listing is by negotiation', () => {
    const listings = new Map<string, CardListing>([['l', { status: 'active', listingType: 'sale', price: 1500000, isNegotiable: true }]]);
    expect(residenceCardFacts([unit({ listingIds: ['l'], price: 200000 })], listings).priceFrom).toBeNull();
  });

  it('leaves parking and storage out of the price, and says null when nothing is priced', () => {
    expect(residenceCardFacts([unit({ unitType: 'parking', price: 10000 }), unit()], new Map()).priceFrom).toBeNull();
  });
});

describe('GET /api/developments (cards)', () => {
  const app = buildApp();
  it('counts and prices each residence as its own page does', async () => {
    const t = await setupDevelopment({ published: true });
    await DevelopmentUnit.updateOne({ _id: t.unit._id }, { $set: { availability: 'available', price: 300000 } });
    const listing = await makeListing(t.owner._id, { title: 'Linked', price: 120000 });
    await linkListing(t.unit, listing._id, true);

    const res = await request(app).get('/api/developments');
    const card = res.body.developments.find((d: { slug: string }) => d.slug === t.dev.slug);
    expect(card.priceFrom).toBe(120000);
    expect(card.stats.available).toBe(1);

    await Property.updateOne({ _id: listing._id }, { $set: { status: 'sold' } });
    const after = (await request(app).get('/api/developments')).body.developments.find((d: { slug: string }) => d.slug === t.dev.slug);
    expect(after.stats.available).toBe(0);
  });
});
