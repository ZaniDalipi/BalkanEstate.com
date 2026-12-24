/**
 * Public explorer projections and the security fixes around them:
 * hidden units, price-on-request, effective availability, draft listings,
 * no ownership/storage internals, follow on unpublished developments and
 * cross-tenant listing detach.
 */
import request from 'supertest';
import DevelopmentUnit from '../../modules/residences/infrastructure/models/DevelopmentUnit';
import DevelopmentFollow from '../../modules/residences/infrastructure/models/DevelopmentFollow';
import DevelopmentScene from '../../modules/residences/infrastructure/models/DevelopmentScene';
import Property from '../../modules/properties/infrastructure/models/Property';
import { createUnit } from '../../modules/residences/application/developmentInventoryService';
import { attachListingToUnit } from '../../modules/residences/application/developmentListingService';
import {
  buildApp,
  setupDevelopment,
  makeListing,
  linkListing,
  makeUser,
  tokenFor,
  encodeId,
} from './helpers/explorerHarness';

const app = buildApp();
const PUB = '/api/developments';
const DASH = '/api/dashboard/developments';
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Every string anywhere in a JSON value. */
const allStrings = (v: unknown, out: string[] = []): string[] => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => allStrings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => allStrings(x, out));
  return out;
};
const allKeys = (v: unknown, out: string[] = []): string[] => {
  if (Array.isArray(v)) v.forEach((x) => allKeys(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) { out.push(k); allKeys(x, out); }
  }
  return out;
};

const setupPublic = async () => {
  const t = await setupDevelopment({ published: true });
  const hidden = await createUnit(t.devId, {
    buildingId: t.building._id, floorId: t.floor._id, unitNumber: 'H1', unitType: 'apartment',
    availability: 'available', visibility: 'hidden', price: 1,
  });
  const onRequest = await createUnit(t.devId, {
    buildingId: t.building._id, floorId: t.floor2._id, unitNumber: 'R1', unitType: 'apartment',
    availability: 'available', price: 999999, pricePerSqm: 5000, priceVisibility: 'on_request',
  });
  const pending = await makeListing(t.owner._id, { status: 'pending', title: 'Pending' });
  const draft = await makeListing(t.owner._id, { status: 'draft', title: 'Draft' });
  await linkListing(t.unit, draft._id, true); // draft is primary on purpose
  await linkListing(t.unit, pending._id);
  return { ...t, hidden, onRequest, pending, draft };
};

describe('GET /:slug', () => {
  it('strips ownership and storage internals and adds per-building stats', async () => {
    const t = await setupPublic();
    t.dev.coverImagePublicId = 'developments/secret/cover';
    await t.dev.save();
    const res = await request(app).get(`${PUB}/${t.dev.slug}`);
    expect(res.status).toBe(200);
    const keys = allKeys(res.body.development);
    for (const k of ['ownerId', 'agencyId', 'coverImagePublicId', 'coverMediaId']) expect(keys).not.toContain(k);
    expect(allStrings(res.body)).not.toContain(String(t.owner._id));
    expect(allStrings(res.body)).not.toContain(encodeId(String(t.owner._id)));
    expect(res.body.development.allowUnitInquiries).toBe(true);
    // A1 → reserved via pending listing, R1 available, H1 hidden (not counted).
    expect(res.body.buildings[0].stats).toEqual({ units: 2, available: 1, withTour: 0 });
    expect(res.body.floors).toHaveLength(2);
  });

  it('says which floors have a published picture — never a draft or deleted one', async () => {
    const t = await setupPublic();
    const scene = (targetId: unknown, extra: Record<string, unknown>) =>
      DevelopmentScene.create({
        developmentId: t.devId, targetType: 'floor', targetId, viewKey: `v-${Math.random().toString(36).slice(2, 8)}`,
        imageUrl: 'https://cdn.test/floor.jpg', imageWidth: 1536, imageHeight: 1024, ...extra,
      });
    await scene(t.floor._id, { published: { hotspots: [], publishedAt: new Date(), version: 1 } });
    await scene(t.floor2._id, {}); // draft only
    const hasViews = async () => {
      const res = await request(app).get(`${PUB}/${t.dev.slug}`);
      expect(res.status).toBe(200);
      return Object.fromEntries(res.body.floors.map((f: { label: string; hasViews: boolean }) => [f.label, f.hasViews]));
    };
    expect(await hasViews()).toEqual({ 'Floor 1': true, 'Floor 2': false });

    // A deleted published picture no longer counts.
    await DevelopmentScene.updateMany({ targetId: t.floor._id }, { $set: { deletedAt: new Date() } });
    expect(await hasViews()).toEqual({ 'Floor 1': false, 'Floor 2': false });
  });

  it('404s a draft development', async () => {
    const t = await setupDevelopment();
    expect((await request(app).get(`${PUB}/${t.dev.slug}`)).status).toBe(404);
    expect((await request(app).get(`${PUB}/${t.dev.slug}/units`)).status).toBe(404);
  });
});

describe('GET /:slug/units', () => {
  it('applies visibility, price-on-request, effective availability and draft rules', async () => {
    const t = await setupPublic();
    const res = await request(app).get(`${PUB}/${t.dev.slug}/units`);
    expect(res.status).toBe(200);
    const numbers = res.body.units.map((u: { unitNumber: string }) => u.unitNumber);
    expect(numbers).toEqual(['A1', 'R1']);

    const a1 = res.body.units.find((u: { unitNumber: string }) => u.unitNumber === 'A1');
    expect(a1.availability).toBe('reserved');
    expect(a1.availabilitySource).toBe('listing');
    expect(a1.listingIds).toEqual([encodeId(String(t.pending._id))]);
    expect(a1.primaryListingId).toBe(encodeId(String(t.pending._id)));
    expect(a1.hasListing).toBe(true);
    expect(a1.priceOnRequest).toBe(false);
    // Its linked listing's sale price (100 000) replaces the unit's own 150 000.
    expect(a1.price).toBe(100000);
    expect(a1.floorLabel).toBe('Floor 1');
    expect(a1.buildingName).toBe('Block A');

    const r1 = res.body.units.find((u: { unitNumber: string }) => u.unitNumber === 'R1');
    expect(r1.priceOnRequest).toBe(true);
    expect(r1).not.toHaveProperty('price');
    expect(r1).not.toHaveProperty('pricePerSqm');
    expect(r1.hasListing).toBe(false);
    expect(r1.floorLevel).toBe(2);

    const strings = allStrings(res.body);
    expect(strings).not.toContain(encodeId(String(t.draft._id)));
    expect(strings).not.toContain(String(t.draft._id));
    const keys = allKeys(res.body.units);
    for (const k of ['visibility', 'priceVisibility', 'mediaIds', 'floorplanMediaId', 'parkingRefs', 'storageRefs']) {
      expect(keys).not.toContain(k);
    }
    expect(JSON.stringify(res.body)).not.toContain('999999');

    expect(res.body.summary).toEqual({ total: 2, available: 1, priceMin: 100000, priceMax: 100000, currency: 'EUR' });
  });
});

describe('GET /:slug/units/:unitId', () => {
  it('returns the unit with sanitized non-draft listings', async () => {
    const t = await setupPublic();
    await DevelopmentUnit.updateOne(
      { _id: t.unit._id },
      { $set: { description: 'Corner flat', floorplan: { url: 'https://cdn/fp.jpg', publicId: 'secret/fp', width: 10, height: 5 } } }
    );
    const res = await request(app).get(`${PUB}/${t.dev.slug}/units/${encodeId(String(t.unit._id))}`);
    expect(res.status).toBe(200);
    expect(res.body.unit.description).toBe('Corner flat');
    expect(res.body.unit.floorplan).toEqual({ url: 'https://cdn/fp.jpg', width: 10, height: 5 });
    expect(res.body.unit.availability).toBe('reserved');
    expect(res.body.development).toEqual({
      name: t.dev.name, slug: t.dev.slug, city: 'Budva', country: 'Montenegro', allowUnitInquiries: true,
    });
    expect(res.body.listings).toHaveLength(1);
    const l = res.body.listings[0];
    expect(l.id).toBe(encodeId(String(t.pending._id)));
    expect(l.status).toBe('pending');
    expect(l.isNegotiable).toBe(false);
    // Each photo keeps its room tag (the fixture's photo has the default, "other") and nothing else.
    expect(l.images).toEqual([{ url: 'https://example.com/a.jpg', tag: 'other' }]);
    const strings = allStrings(res.body);
    expect(strings).not.toContain('secret/key/a');
    expect(strings).not.toContain('secret/fp');
    expect(strings).not.toContain('owner-private@example.com');
    expect(allKeys(res.body)).not.toContain('sellerId');
  });

  it('404s a hidden unit, an unknown unit and another development’s unit', async () => {
    const t = await setupPublic();
    const other = await setupDevelopment({ published: true });
    expect((await request(app).get(`${PUB}/${t.dev.slug}/units/${encodeId(String(t.hidden._id))}`)).status).toBe(404);
    expect((await request(app).get(`${PUB}/${t.dev.slug}/units/${encodeId(String(other.unit._id))}`)).status).toBe(404);
    expect((await request(app).get(`${PUB}/${t.dev.slug}/units/nonsense`)).status).toBe(404);
  });

  it('labels listing photos with their room tag, passing on only known tags', async () => {
    const t = await setupPublic();
    // Written straight to the collection, as old or imported data could be, past the model's validation.
    await Property.collection.updateOne(
      { _id: t.pending._id },
      { $set: { images: [{ url: 'https://cdn.test/a.jpg', tag: 'kitchen' }, { url: 'https://cdn.test/b.jpg', tag: '<script>alert(1)</script>' }, { url: 'https://cdn.test/c.jpg' }] } }
    );
    const res = await request(app).get(`${PUB}/${t.dev.slug}/units/${encodeId(String(t.unit._id))}`);
    expect(res.status).toBe(200);
    const listing = res.body.listings.find((l: { id: string }) => l.id === encodeId(String(t.pending._id)));
    expect(listing.images).toEqual([
      { url: 'https://cdn.test/a.jpg', tag: 'kitchen' },
      { url: 'https://cdn.test/b.jpg' },
      { url: 'https://cdn.test/c.jpg' },
    ]);
  });

  it('shows the linked listing\'s cover, every floor plan and up to 35 of its photos on a unit with none of its own', async () => {
    const t = await setupPublic();
    const photos = Array.from({ length: 40 }, (_, i) => ({ url: `https://cdn.test/${i}.jpg`, tag: 'other', floorplanSpot: { x: i, y: i, angle: 0, floor: i % 2 } }));
    await Property.updateOne(
      { _id: t.pending._id },
      { $set: { images: photos, imageUrl: 'https://cdn.test/cover.jpg', floorplans: [{ url: 'https://cdn.test/f1.png', label: 'Floor 1' }, { url: 'https://cdn.test/f2.png' }] } }
    );

    const list = await request(app).get(`${PUB}/${t.dev.slug}/units`);
    const a1 = list.body.units.find((u: { unitNumber: string }) => u.unitNumber === 'A1');
    expect(a1.coverUrl).toBe('https://cdn.test/cover.jpg');
    expect(a1.floorplan).toEqual({ url: 'https://cdn.test/f1.png' });
    expect(a1.floorplanSource).toBe('listing');
    expect(a1).not.toHaveProperty('floorplans');

    const res = await request(app).get(`${PUB}/${t.dev.slug}/units/${encodeId(String(t.unit._id))}`);
    expect(res.body.unit.floorplans).toEqual([{ url: 'https://cdn.test/f1.png', label: 'Floor 1' }, { url: 'https://cdn.test/f2.png' }]);
    const listing = res.body.listings[0];
    expect(listing.images).toHaveLength(35);
    expect(listing.images[1]).toEqual({ url: 'https://cdn.test/1.jpg', tag: 'other', floorplanSpot: { x: 1, y: 1, angle: 0, floor: 1 } });
  });

  it('shows the linked listing\'s beds, baths, area and sale price on the unit', async () => {
    const t = await setupPublic();
    await DevelopmentUnit.updateOne(
      { _id: t.unit._id },
      { $set: { beds: 1, baths: 1, totalArea: 112, netArea: 105, price: 150000, priceVisibility: 'on_request' } }
    );
    await Property.updateOne({ _id: t.pending._id }, { $set: { beds: 2, baths: 2, sqft: 100, price: 250000 } });

    const list = await request(app).get(`${PUB}/${t.dev.slug}/units`);
    const a1 = list.body.units.find((u: { unitNumber: string }) => u.unitNumber === 'A1');
    expect(a1).toMatchObject({ beds: 2, baths: 2, totalArea: 100, price: 250000, pricePerSqm: 2500, currency: 'EUR', priceOnRequest: false, factsSource: 'listing' });
    // The unit's own net area would contradict the listing's 100 m².
    expect(a1).not.toHaveProperty('netArea');

    const detail = await request(app).get(`${PUB}/${t.dev.slug}/units/${encodeId(String(t.unit._id))}`);
    expect(detail.body.unit).toMatchObject({ beds: 2, baths: 2, totalArea: 100, price: 250000 });
  });

  it('says "price on request" while its linked listing is by negotiation, and shows the price again after', async () => {
    const t = await setupPublic();
    await DevelopmentUnit.updateOne({ _id: t.unit._id }, { $set: { price: 150000, priceVisibility: 'public' } });
    await Property.updateOne({ _id: t.pending._id }, { $set: { price: 1500000, isNegotiable: true } });
    const a1 = async () => (await request(app).get(`${PUB}/${t.dev.slug}/units`)).body.units.find((u: { unitNumber: string }) => u.unitNumber === 'A1');
    const negotiable = await a1();
    expect(negotiable.priceOnRequest).toBe(true);
    expect(negotiable.priceNegotiable).toBe(true);
    expect(negotiable).not.toHaveProperty('price');
    expect(negotiable).not.toHaveProperty('pricePerSqm');

    await Property.updateOne({ _id: t.pending._id }, { $set: { isNegotiable: false } });
    const priced = await a1();
    expect(priced).toMatchObject({ priceOnRequest: false, price: 1500000 });
    expect(priced).not.toHaveProperty('priceNegotiable');
  });

  it('never shows a rent as the unit\'s price', async () => {
    const t = await setupPublic();
    await DevelopmentUnit.updateOne({ _id: t.unit._id }, { $set: { price: 150000, priceVisibility: 'on_request' } });
    await Property.updateOne({ _id: t.pending._id }, { $set: { listingType: 'rent', price: 900 } });
    const list = await request(app).get(`${PUB}/${t.dev.slug}/units`);
    const a1 = list.body.units.find((u: { unitNumber: string }) => u.unitNumber === 'A1');
    expect(a1.priceOnRequest).toBe(true);
    expect(a1).not.toHaveProperty('price');
    expect(a1.beds).toBe(2);
  });

  it('keeps the unit\'s own plan and first photo ahead of its listing\'s', async () => {
    const t = await setupPublic();
    await Property.updateOne({ _id: t.pending._id }, { $set: { floorplans: [{ url: 'https://cdn.test/listing-plan.png' }] } });
    await DevelopmentUnit.updateOne(
      { _id: t.unit._id },
      { $set: { floorplan: { url: 'https://cdn.test/own-plan.png' }, gallery: [{ url: 'https://cdn.test/own.jpg' }] } }
    );
    const list = await request(app).get(`${PUB}/${t.dev.slug}/units`);
    const a1 = list.body.units.find((u: { unitNumber: string }) => u.unitNumber === 'A1');
    expect(a1.coverUrl).toBe('https://cdn.test/own.jpg');
    expect(a1.floorplan).toEqual({ url: 'https://cdn.test/own-plan.png' });
    expect(a1.floorplanSource).toBe('unit');
  });

  it('hides the on-request price on the detail too', async () => {
    const t = await setupPublic();
    const res = await request(app).get(`${PUB}/${t.dev.slug}/units/${encodeId(String(t.onRequest._id))}`);
    expect(res.status).toBe(200);
    expect(res.body.unit.priceOnRequest).toBe(true);
    expect(res.body.unit).not.toHaveProperty('price');
    expect(res.body.unit).not.toHaveProperty('pricePerSqm');
  });
});

describe('GET /api/developments (discovery list)', () => {
  it('does not expose owner ids', async () => {
    const t = await setupDevelopment({ published: true });
    const res = await request(app).get(PUB);
    expect(res.status).toBe(200);
    expect(res.body.developments).toHaveLength(1);
    expect(allKeys(res.body.developments)).not.toContain('ownerId');
    expect(allStrings(res.body)).not.toContain(encodeId(String(t.owner._id)));
  });
});

describe('follow endpoints', () => {
  it('404 on a draft development, work on a published one', async () => {
    const draft = await setupDevelopment();
    const buyer = await makeUser();
    const token = tokenFor(buyer._id);
    expect((await request(app).post(`${PUB}/${draft.dev.slug}/follow`).set(auth(token)).send({})).status).toBe(404);
    expect((await request(app).get(`${PUB}/${draft.dev.slug}/follow`).set(auth(token))).status).toBe(404);
    expect((await request(app).delete(`${PUB}/${draft.dev.slug}/follow`).set(auth(token))).status).toBe(404);
    expect(await DevelopmentFollow.countDocuments({})).toBe(0);

    const pub = await setupDevelopment({ published: true });
    const ok = await request(app).post(`${PUB}/${pub.dev.slug}/follow`).set(auth(token)).send({});
    expect(ok.status).toBe(200);
    expect(ok.body.following).toBe(true);
    const following = await request(app).get(`${PUB}/following`).set(auth(token));
    expect(following.body.developments).toHaveLength(1);
    expect(allKeys(following.body.developments)).not.toContain('ownerId');
  });
});

describe('detach listing — cross-tenant', () => {
  it('refuses to detach via another development’s unit or a listing not on the unit', async () => {
    const victim = await setupDevelopment();
    const attacker = await setupDevelopment();
    const listing = await makeListing(victim.owner._id);
    await attachListingToUnit({
      user: victim.owner as never,
      developmentId: String(victim.devId),
      unitId: String(victim.unit._id),
      listingId: String(listing._id),
    });

    // Attacker names the victim's unit under their own development.
    const viaForeignUnit = await request(app)
      .delete(`${DASH}/${attacker.devEnc}/units/${encodeId(String(victim.unit._id))}/listings/${encodeId(String(listing._id))}`)
      .set(auth(attacker.ownerToken));
    expect(viaForeignUnit.status).toBe(404);

    // Attacker names their own unit with the victim's listing.
    const viaOwnUnit = await request(app)
      .delete(`${DASH}/${attacker.devEnc}/units/${encodeId(String(attacker.unit._id))}/listings/${encodeId(String(listing._id))}`)
      .set(auth(attacker.ownerToken));
    expect(viaOwnUnit.status).toBe(404);

    const reloaded = await Property.findById(listing._id);
    expect(String(reloaded!.unitId)).toBe(String(victim.unit._id));
    expect(String(reloaded!.developmentId)).toBe(String(victim.devId));
    const unit = await DevelopmentUnit.findById(victim.unit._id);
    expect(unit!.listingIds.map(String)).toContain(String(listing._id));

    // The rightful owner can still detach.
    const ok = await request(app)
      .delete(`${DASH}/${victim.devEnc}/units/${encodeId(String(victim.unit._id))}/listings/${encodeId(String(listing._id))}`)
      .set(auth(victim.ownerToken));
    expect(ok.status).toBe(200);
    expect((await Property.findById(listing._id))!.unitId).toBeFalsy();
  });

  it('attach/preview cannot target another development’s unit', async () => {
    const victim = await setupDevelopment();
    const attacker = await setupDevelopment();
    const listing = await makeListing(attacker.owner._id);
    const preview = await request(app)
      .post(`${DASH}/${attacker.devEnc}/units/${encodeId(String(victim.unit._id))}/listings/preview`)
      .set(auth(attacker.ownerToken))
      .send({ listingId: encodeId(String(listing._id)) });
    expect(preview.status).toBe(404);
    const attach = await request(app)
      .post(`${DASH}/${attacker.devEnc}/units/${encodeId(String(victim.unit._id))}/listings`)
      .set(auth(attacker.ownerToken))
      .send({ listingId: encodeId(String(listing._id)) });
    expect(attach.status).toBe(404);
    expect((await DevelopmentUnit.findById(victim.unit._id))!.listingIds).toHaveLength(0);
  });
});
