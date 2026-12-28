/** A listing's own 360° rooms, over HTTP (real mongod): uploaded while writing, saved with the listing, removed. */
import express from 'express';
import request from 'supertest';

process.env.R2_ACCOUNT_ID = 'acct';
process.env.R2_ACCESS_KEY_ID = 'key';
process.env.R2_SECRET_ACCESS_KEY = 'secret';
process.env.R2_BUCKET = 'media';
process.env.R2_PUBLIC_URL = 'https://media.example.com';

const media = { upload: jest.fn(), remove: jest.fn(), file: jest.fn() };
jest.mock('../services/mediaService', () => ({
  ...jest.requireActual('../services/mediaService'),
  uploadImage: (...args: unknown[]) => media.upload(...args),
  deleteImage: (...args: unknown[]) => media.remove(...args),
  organizeListingMedia: (...args: unknown[]) => media.file(...args),
  isMediaStorageConfigured: () => true,
}));

import MediaAsset from '../models/MediaAsset';
import Property from '../models/Property';
import propertyRoutes from '../routes/propertyRoutes';
import { encodeId } from '../utils/idObfuscation';
import { makeListing, makeUser, tokenFor } from './developments/helpers/explorerHarness';

const app = express();
app.use(express.json());
app.use('/api/properties', propertyRoutes);

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
let seq = 0;
/** A panorama as an earlier upload left it: a draft of this owner. */
const picture = async (ownerId: unknown, extra: Record<string, unknown> = {}) => {
  const key = `users/x/tours/pano-${++seq}`;
  await MediaAsset.create({ key, bucket: 'public', kind: 'property-tour', ownerId, status: 'draft', width: 4096, height: 2048, bytes: 1, contentType: 'image/webp', ...extra });
  return key;
};
const setup = async () => {
  const user = await makeUser({ phone: '+38267000000' });
  const listing = await makeListing(user._id, { floorplans: [{ url: 'https://x.test/a.png' }] });
  const save = (body: Record<string, unknown>) => request(app).put(`/api/properties/${encodeId(String(listing._id))}`).set('Authorization', `Bearer ${tokenFor(user._id)}`).send(body);
  const stored = async () => (await Property.findById(listing._id).lean())!;
  return { user, listing, save, stored };
};

beforeEach(() => {
  media.upload.mockReset();
  media.remove.mockReset().mockResolvedValue(undefined);
  // Moves a draft once; a second move of the same file finds nothing, as in the store.
  const moved = new Set<string>();
  media.file.mockReset().mockImplementation(async (refs: { url: string; publicId: string; tag: string }[]) =>
    refs.map((ref) => {
      if (!ref.publicId) return ref;
      if (moved.has(ref.publicId)) throw new Error(`${ref.publicId} was moved already`);
      moved.add(ref.publicId);
      const publicId = ref.publicId.replace('drafts', 'filed');
      return { ...ref, publicId, url: `https://x.test/${publicId}` };
    })
  );
});

describe('uploading a picture for the form', () => {
  const send = (token: string) => request(app).post('/api/properties/tour-rooms').set('Authorization', `Bearer ${token}`).attach('panorama', PNG, { filename: 'p.png', contentType: 'image/png' });

  it('stores a whole sphere and hands back its key', async () => {
    const { user } = await setup();
    media.upload.mockResolvedValue({ url: 'https://x.test/p.jpg', publicId: 'k', width: 4096, height: 2048, bytes: 9 });
    const res = await send(tokenFor(user._id));
    expect(res.status).toBe(201);
    expect(res.body.picture).toEqual({ url: 'https://x.test/p.jpg', publicId: 'k', width: 4096, height: 2048 });
    expect(media.upload).toHaveBeenCalledWith(expect.any(Buffer), expect.objectContaining({ type: 'property-tour', userId: String(user._id), maxWidth: 5760, maxHeight: 2880 }));
  });

  it('refuses an ordinary photo, a small one and a visitor', async () => {
    const { user } = await setup();
    media.upload.mockResolvedValueOnce({ url: 'u', publicId: 'flat', width: 4000, height: 3000 });
    const flat = await send(tokenFor(user._id));
    expect([flat.status, flat.body.code]).toEqual([400, 'PANORAMA_SHAPE']);
    expect(media.remove).toHaveBeenCalledWith('flat');
    media.upload.mockResolvedValueOnce({ url: 'u', publicId: 'small', width: 1000, height: 500 });
    expect((await send(tokenFor(user._id))).body.code).toBe('PANORAMA_SMALL');
    expect((await request(app).post('/api/properties/tour-rooms')).status).toBe(401);
  });
});

describe('saving the rooms with the listing', () => {
  it('takes the picture from the store, not from the form, and marks the listing as having a tour', async () => {
    const { user, save, stored } = await setup();
    const key = await picture(user._id);
    const res = await save({ tourRooms: [{ publicId: key, kind: 'kitchen', name: ' Big ', url: 'https://evil.test/x.jpg', width: 1, spot: { x: 5, y: 6, angle: 360 } }] });
    expect(res.status).toBe(200);
    const after = await stored();
    expect(after.tourRooms).toMatchObject([{ kind: 'kitchen', name: 'Big', publicId: key, width: 4096, height: 2048, spot: { x: 5, y: 6, angle: 0 } }]);
    expect(after.tourRooms![0].url).toContain(key);
    expect(after.hasVirtualTour360).toBe(true);

    const page = await request(app).get(`/api/properties/${res.body.property.id ?? res.body.property._id}`);
    expect(page.body.property.tourRooms).toHaveLength(1);
  });

  it('keeps a room’s id when it is edited, leaves the tour alone when it isn’t sent, and deletes what is removed', async () => {
    const { user, save, stored } = await setup();
    const [a, b] = [await picture(user._id), await picture(user._id)];
    await save({ tourRooms: [{ publicId: a, kind: 'kitchen' }, { publicId: b, kind: 'bedroom' }] });
    const id = (await stored()).tourRooms![1].id;
    await save({ title: 'Another title' });
    expect((await stored()).tourRooms).toHaveLength(2);

    await save({ tourRooms: [{ publicId: b, kind: 'office', spot: { x: 1, y: 1, angle: 1, floor: 3 } }] });
    const [left] = (await stored()).tourRooms!;
    expect(left).toMatchObject({ id, kind: 'office' });
    // There is no fourth floor plan to stand on.
    expect(left.spot).toBeUndefined();
    expect(media.remove).toHaveBeenCalledTimes(1);
    expect(media.remove).toHaveBeenCalledWith(a);

    await save({ tourRooms: [], hasVirtualTour360: true });
    expect((await stored()).hasVirtualTour360).toBe(false);
  });

  it('refuses another owner’s picture, one on another listing, a photo, and a broken list', async () => {
    const { user, save, stored } = await setup();
    const other = await makeUser();
    const taken = await makeListing(user._id);
    const room = (publicId: string) => ({ publicId, kind: 'kitchen' });
    const refused = [
      [room(await picture(other._id))],
      [room(await picture(user._id, { propertyId: taken._id }))],
      [room(await picture(user._id, { kind: 'property' }))],
      [{ ...room(await picture(user._id)), kind: 'spaceship' }],
      Array.from({ length: 21 }, (_, i) => room(`k${i}`)),
      'rooms',
    ];
    for (const tourRooms of refused) {
      const res = await save({ tourRooms });
      expect(res.status).toBe(400);
      expect(res.body.errors[0].field).toBe('tourRooms');
    }
    expect((await stored()).tourRooms ?? []).toHaveLength(0);
  });

  it('keeps the tour flag of a listing that only has a link', async () => {
    const { user, save, stored } = await setup();
    const key = await picture(user._id);
    await save({ virtualTour360Url: 'https://kuula.co/x', hasVirtualTour360: true, tourRooms: [{ publicId: key, kind: 'other' }] });
    await save({ tourRooms: [] });
    expect(await stored()).toMatchObject({ hasVirtualTour360: true, virtualTour360Url: 'https://kuula.co/x' });
    await save({ virtualTour360Url: '', hasVirtualTour360: false });
    expect(await stored()).toMatchObject({ hasVirtualTour360: false, virtualTour360Url: '' });
  });

  it('is part of a new listing', async () => {
    const { user } = await setup();
    const key = await picture(user._id);
    const body = { title: 'New', listingType: 'sale', price: 90000, address: 'Main 1', city: 'Budva', country: 'Montenegro', beds: 1, baths: 1, livingRooms: 1, sqft: 50, yearBuilt: 2000, parking: 0, description: 'A flat with a view of the sea.', imageUrl: 'https://x.test/1.jpg', images: [{ url: 'https://x.test/1.jpg', tag: 'other' }], lat: 42.3, lng: 18.8, propertyType: 'apartment', createdAsRole: 'private_seller' };
    const post = (extra: object) => request(app).post('/api/properties').set('Authorization', `Bearer ${tokenFor(user._id)}`).send({ ...body, ...extra });
    expect((await post({ tourRooms: [{ publicId: 'gone', kind: 'kitchen' }] })).status).toBe(400);
    const res = await post({ tourRooms: [{ publicId: key, kind: 'kitchen' }] });
    expect(res.body).not.toHaveProperty('errors');
    expect(res.status).toBe(201);
    expect(res.body.property.tourRooms).toHaveLength(1);
    expect(res.body.property.hasVirtualTour360).toBe(true);
  });

  it('is filed with the plan of every floor under the new listing', async () => {
    const { user } = await setup();
    const key = await picture(user._id, { key: 'users/x/listings/drafts/tours/p1' }).then(() => 'users/x/listings/drafts/tours/p1');
    const plan = (n: string) => ({ url: `https://x.test/${n}`, label: n, publicId: `users/x/listings/drafts/photos/${n}` });
    const res = await request(app).post('/api/properties').set('Authorization', `Bearer ${tokenFor(user._id)}`).send({
      title: 'Two floors', listingType: 'sale', price: 90000, address: 'Main 1', city: 'Budva', country: 'Montenegro', beds: 1, baths: 1, livingRooms: 1, sqft: 50, yearBuilt: 2000, parking: 0,
      description: 'A flat with a view of the sea.', imageUrl: 'https://x.test/1.jpg', images: [{ url: 'https://x.test/1.jpg', tag: 'other' }], lat: 42.3, lng: 18.8, propertyType: 'apartment', createdAsRole: 'private_seller',
      floorplans: [plan('ground'), plan('attic')],
      tourRooms: [{ publicId: key, kind: 'bedroom', spot: { x: 1, y: 2, angle: 3, floor: 1 } }],
    });
    expect(res.status).toBe(201);
    const saved = (await Property.findOne({ title: 'Two floors' }).lean())!;
    expect(saved.floorplans!.map((p) => [p.label, p.publicId])).toEqual([['ground', 'users/x/listings/filed/photos/ground'], ['attic', 'users/x/listings/filed/photos/attic']]);
    expect(saved.floorplanUrl).toBe(saved.floorplans![0].url);
    expect(saved.tourRooms).toMatchObject([{ publicId: 'users/x/listings/filed/tours/p1', spot: { floor: 1 } }]);
  });
});
