/** An apartment's uploaded 360° tour, over HTTP (real mongod): rooms added, edited, removed, and what visitors get. */
import request from 'supertest';

const media = { upload: jest.fn(), remove: jest.fn() };
jest.mock('../../services/mediaService', () => ({
  ...jest.requireActual('../../services/mediaService'),
  uploadImage: (...args: unknown[]) => media.upload(...args),
  deleteImage: (...args: unknown[]) => media.remove(...args),
  isMediaStorageConfigured: () => true,
}));

import DevelopmentUnit from '../../models/DevelopmentUnit';
import Property from '../../models/Property';
import { addMember, buildApp, linkListing, makeListing, setupDevelopment } from './helpers/explorerHarness';

const app = buildApp();
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let seq = 0;
const nextUpload = (width = 4096, height = 2048) => {
  const key = `pano-${++seq}`;
  media.upload.mockResolvedValueOnce({ url: `https://cdn.test/${key}.jpg`, publicId: key, width, height });
  return key;
};

const setup = async () => {
  const s = await setupDevelopment({ published: true });
  const base = `/api/dashboard/developments/${s.devEnc}/units/${s.enc(s.unit._id)}/tour-rooms`;
  const auth = (r: request.Test, token = s.ownerToken) => r.set('Authorization', `Bearer ${token}`);
  const add = (fields: Record<string, string>, token?: string) => {
    const r = auth(request(app).post(base), token);
    for (const [k, v] of Object.entries(fields)) void r.field(k, v);
    return r.attach('panorama', PNG, { filename: 'p.png', contentType: 'image/png' });
  };
  const edit = (rooms: unknown) => auth(request(app).patch(base)).send({ rooms });
  const remove = (id: string) => auth(request(app).delete(`${base}/${id}`));
  const detail = async () => (await request(app).get(`/api/developments/${s.dev.slug}/units/${s.enc(s.unit._id)}`)).body.unit;
  return { ...s, base, add, edit, remove, detail };
};

beforeEach(() => {
  media.upload.mockReset();
  media.remove.mockReset().mockResolvedValue(undefined);
});

describe('360° rooms', () => {
  it('adds rooms and shows them to visitors, without storage keys', async () => {
    const s = await setup();
    nextUpload();
    const first = await s.add({ kind: 'living_room' });
    expect(first.status).toBe(201);
    expect(media.upload).toHaveBeenCalledWith(expect.any(Buffer), expect.objectContaining({ type: 'development-tour', maxWidth: 5760, maxHeight: 2880 }));
    nextUpload();
    const second = await s.add({ kind: 'bedroom', name: ' Master ' });
    expect(second.body.unit.tourRooms).toMatchObject([{ kind: 'living_room' }, { kind: 'bedroom', name: 'Master' }]);
    expect(JSON.stringify(second.body)).not.toContain('publicId');

    const unit = await s.detail();
    expect(unit.tourRoomCount).toBe(2);
    expect(unit.tourRooms.map((r: { id: string }) => r.id)).toEqual(second.body.unit.tourRooms.map((r: { id: string }) => r.id));
    expect(JSON.stringify(unit)).not.toContain('publicId');

    const list = (await request(app).get(`/api/developments/${s.dev.slug}/units`)).body.units;
    expect(list[0].tourRoomCount).toBe(2);
    expect(list[0]).not.toHaveProperty('tourRooms');
    const project = (await request(app).get(`/api/developments/${s.dev.slug}`)).body;
    expect(project.buildings[0].stats.withTour).toBe(1);
  });

  it('refuses a picture that is not a whole sphere, or too small, and deletes it', async () => {
    const s = await setup();
    const photo = nextUpload(4000, 3000);
    expect((await s.add({ kind: 'kitchen' })).body.code).toBe('PANORAMA_SHAPE');
    const small = nextUpload(1000, 500);
    expect((await s.add({ kind: 'kitchen' })).body).toMatchObject({ code: 'PANORAMA_SMALL', details: { params: { min: 2048 } } });
    expect(media.remove.mock.calls.flat()).toEqual([photo, small]);
  });

  it('refuses an unknown room before storing anything', async () => {
    const s = await setup();
    expect((await s.add({ kind: 'dungeon' })).body).toMatchObject({ code: 'FIELD_INVALID', details: { field: 'kind' } });
    expect(media.upload).not.toHaveBeenCalled();
  });

  it('holds at most 20 rooms', async () => {
    const s = await setup();
    const rooms = Array.from({ length: 20 }, (_, i) => ({ id: `r${i}`, kind: 'bedroom', url: `https://cdn.test/${i}.jpg`, width: 4096, height: 2048 }));
    await DevelopmentUnit.updateOne({ _id: s.unit._id }, { $set: { tourRooms: rooms } });
    expect((await s.add({ kind: 'kitchen' })).body.code).toBe('TOUR_FULL');
  });

  it('saves the order, names and places; places need a floor plan', async () => {
    const s = await setup();
    nextUpload();
    await s.add({ kind: 'living_room' });
    nextUpload();
    const [a, b] = (await s.add({ kind: 'kitchen' })).body.unit.tourRooms;
    const rooms = [
      { id: b.id, kind: 'kitchen', name: 'Kitchen corner', spot: { x: 20, y: 30, angle: 90 } },
      { id: a.id, kind: 'living_room' },
    ];
    expect((await s.edit(rooms)).body.code).toBe('FLOORPLAN_REQUIRED');
    await DevelopmentUnit.updateOne({ _id: s.unit._id }, { $set: { floorplan: { url: 'https://cdn.test/plan.jpg' } } });
    expect((await s.edit(rooms)).status).toBe(200);
    const unit = await s.detail();
    expect(unit.tourRooms).toMatchObject([{ id: b.id, name: 'Kitchen corner', spot: { x: 20, y: 30, angle: 90 } }, { id: a.id }]);
    expect(unit.tourRooms[1]).not.toHaveProperty('spot');
    // The pictures stayed on the server, keys included.
    const stored = await DevelopmentUnit.findById(s.unit._id);
    expect(stored!.tourRooms.every((r) => r.publicId)).toBe(true);
    expect((await s.edit([rooms[0]])).body.code).toBe('TOUR_ROOMS_CHANGED');
  });

  it('removes a room and its file', async () => {
    const s = await setup();
    const key = nextUpload();
    const [room] = (await s.add({ kind: 'hallway' })).body.unit.tourRooms;
    expect((await s.remove(room.id)).body.unit.tourRooms).toEqual([]);
    expect(media.remove).toHaveBeenCalledWith(key);
    expect((await s.remove(room.id)).status).toBe(404);
    expect(await s.detail()).not.toHaveProperty('tourRoomCount');
  });

  it('is closed to people who may not upload, and to other projects', async () => {
    const s = await setup();
    const viewer = await addMember(s.devId, 'viewer');
    expect((await s.add({ kind: 'kitchen' }, viewer.token)).status).toBe(403);
    const other = await setupDevelopment();
    const foreign = `/api/dashboard/developments/${other.devEnc}/units/${s.enc(s.unit._id)}/tour-rooms`;
    expect((await request(app).patch(foreign).set('Authorization', `Bearer ${other.ownerToken}`).send({ rooms: [] })).status).toBe(404);
  });

  it('tells the listing page that its apartment can be walked through', async () => {
    const s = await setup();
    const listing = await makeListing(s.owner._id, { status: 'active' });
    await linkListing(s.unit, listing._id, true);
    await Property.updateOne({ _id: listing._id }, { $set: { developmentId: s.devId, unitId: s.unit._id } });
    const { getListingResidence } = await import('../../services/developments/developmentPublicService');
    expect((await getListingResidence(s.enc(listing._id)))!.unit).not.toHaveProperty('hasTourRooms');
    nextUpload();
    await s.add({ kind: 'kitchen' });
    expect((await getListingResidence(s.enc(listing._id)))!.unit).toMatchObject({ hasTourRooms: true });
  });
});
