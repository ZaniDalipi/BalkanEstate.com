/** Times of day of a building view, over HTTP (real mongod): add, replace, remove, and what visitors get. */
import request from 'supertest';

const media = { upload: jest.fn(), remove: jest.fn() };
jest.mock('../../services/mediaService', () => ({
  ...jest.requireActual('../../services/mediaService'),
  uploadImage: (...args: unknown[]) => media.upload(...args),
  deleteImage: (...args: unknown[]) => media.remove(...args),
  isMediaStorageConfigured: () => true,
}));

import DevelopmentScene from '../../models/DevelopmentScene';
import { addMember, buildApp, setupDevelopment } from './helpers/explorerHarness';

const app = buildApp();
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let seq = 0;
const nextUpload = (width = 1600, height = 900) => {
  const key = `light-${++seq}`;
  media.upload.mockResolvedValueOnce({ url: `https://cdn.test/${key}.jpg`, publicId: key, width, height });
  return key;
};

const setup = async () => {
  const s = await setupDevelopment({ published: true });
  const scene = await DevelopmentScene.create({
    developmentId: s.devId,
    targetType: 'building',
    targetId: s.building._id,
    imageUrl: 'https://cdn.test/main.jpg',
    imagePublicId: 'main',
    imageWidth: 1600,
    imageHeight: 900,
    published: { hotspots: [], version: 1, publishedAt: new Date() },
  });
  const base = `/api/dashboard/developments/${s.devEnc}/scenes/${s.enc(scene._id)}`;
  const put = (light: string, token = s.ownerToken) =>
    request(app).put(`${base}/lights/${light}`).set('Authorization', `Bearer ${token}`).attach('image', PNG, { filename: 'a.png', contentType: 'image/png' });
  const main = (light: unknown) => request(app).patch(`${base}/light`).set('Authorization', `Bearer ${s.ownerToken}`).send({ light });
  const remove = (light: string) => request(app).delete(`${base}/lights/${light}`).set('Authorization', `Bearer ${s.ownerToken}`);
  const publicView = async () =>
    (await request(app).get(`/api/developments/${s.dev.slug}/views`).query({ targetType: 'building', targetId: s.enc(s.building._id) })).body.views[0];
  return { ...s, scene, base, put, main, remove, publicView };
};

beforeEach(() => {
  media.upload.mockReset();
  media.remove.mockReset().mockResolvedValue(undefined);
});

describe('times of day', () => {
  it('shows visitors the pictures in day order, and nothing extra before there are any', async () => {
    const s = await setup();
    expect(await s.publicView()).not.toHaveProperty('lights');
    const night = nextUpload();
    expect((await s.put('night')).status).toBe(200);
    const golden = nextUpload();
    expect((await s.put('golden')).status).toBe(200);
    expect(await s.publicView()).toMatchObject({
      light: 'day',
      lights: [
        { light: 'golden', imageUrl: `https://cdn.test/${golden}.jpg` },
        { light: 'night', imageUrl: `https://cdn.test/${night}.jpg` },
      ],
    });
    expect(JSON.stringify(await s.publicView())).not.toContain('publicId');
  });

  it('replaces the picture of a light and deletes the old file', async () => {
    const s = await setup();
    const first = nextUpload();
    await s.put('night');
    const second = nextUpload();
    const res = await s.put('night');
    expect(res.body.scene.lightImages).toHaveLength(1);
    expect(res.body.scene.lightImages[0].url).toContain(second);
    expect(media.remove).toHaveBeenCalledWith(first);
  });

  it('refuses another shape and deletes the upload', async () => {
    const s = await setup();
    const key = nextUpload(1000, 1000);
    const res = await s.put('night');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'LIGHT_SHAPE', details: { params: { width: 1600, height: 900 } } });
    expect(media.remove).toHaveBeenCalledWith(key);
    expect(await s.publicView()).not.toHaveProperty('lights');
  });

  it('keeps one picture per time of day, the main one included', async () => {
    const s = await setup();
    expect((await s.put('day')).body.code).toBe('LIGHT_TAKEN');
    expect(media.upload).not.toHaveBeenCalled();
    nextUpload();
    await s.put('night');
    expect((await s.main('night')).body.code).toBe('LIGHT_TAKEN');
    expect((await s.main('golden')).body.scene.light).toBe('golden');
    nextUpload();
    expect((await s.put('day')).status).toBe(200);
  });

  it('refuses unknown times of day', async () => {
    const s = await setup();
    expect((await s.put('noon')).status).toBe(400);
    expect((await s.main({ $ne: 'day' })).status).toBe(400);
  });

  it('removes a picture, and says so when there is none', async () => {
    const s = await setup();
    const key = nextUpload();
    await s.put('dusk');
    expect((await s.remove('dusk')).body.scene.lightImages).toEqual([]);
    expect(media.remove).toHaveBeenCalledWith(key);
    expect((await s.remove('dusk')).status).toBe(404);
  });

  it('deletes every picture with the view', async () => {
    const s = await setup();
    const key = nextUpload();
    await s.put('night');
    await request(app).delete(s.base).set('Authorization', `Bearer ${s.ownerToken}`).expect(200);
    expect(media.remove.mock.calls.flat()).toEqual(['main', key]);
  });

  it('works on views saved before there were times of day', async () => {
    const s = await setup();
    await DevelopmentScene.collection.updateOne({ _id: s.scene._id as never }, { $unset: { light: '', lightImages: '' } });
    expect(await s.publicView()).not.toHaveProperty('lights');
    nextUpload();
    expect((await s.put('night')).body.scene.lightImages).toHaveLength(1);
  });

  it('is closed to people who may not edit views, and to other projects', async () => {
    const s = await setup();
    const viewer = await addMember(s.devId, 'viewer');
    expect((await s.put('night', viewer.token)).status).toBe(403);
    const other = await setupDevelopment();
    const foreign = `/api/dashboard/developments/${other.devEnc}/scenes/${s.enc(s.scene._id)}/light`;
    expect((await request(app).patch(foreign).set('Authorization', `Bearer ${other.ownerToken}`).send({ light: 'night' })).status).toBe(404);
  });
});
