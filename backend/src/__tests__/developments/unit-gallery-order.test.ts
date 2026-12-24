/** Putting a unit's photos in a new order (PATCH …/gallery/order). */
import request from 'supertest';
import DevelopmentUnit from '../../modules/residences/infrastructure/models/DevelopmentUnit';
import { buildApp, setupDevelopment, addMember } from './helpers/explorerHarness';

const app = buildApp();
const DASH = '/api/dashboard/developments';
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
const A = 'https://cdn.example.com/a.jpg';
const B = 'https://cdn.example.com/b.jpg';
const C = 'https://cdn.example.com/c.jpg';

const seed = async () => {
  const t = await setupDevelopment();
  await DevelopmentUnit.updateOne(
    { _id: t.unit._id },
    { $set: { gallery: [{ url: A, publicId: 'k/a' }, { url: B, publicId: 'k/b', floorplanSpot: { x: 10, y: 20, angle: 90 } }, { url: C, publicId: 'k/c' }] } }
  );
  return { t, url: `${DASH}/${t.devEnc}/units/${t.enc(t.unit._id)}/gallery/order` };
};

describe('PATCH /units/:unitId/gallery/order', () => {
  it('stores the new order, each photo keeping its place on the plan', async () => {
    const { t, url } = await seed();
    const res = await request(app).patch(url).set(auth(t.ownerToken)).send({ urls: [B, C, A] });
    expect(res.status).toBe(200);
    expect(res.body.unit.gallery.map((g: { url: string }) => g.url)).toEqual([B, C, A]);
    const stored = (await DevelopmentUnit.findById(t.unit._id))!.gallery;
    expect(stored.map((g) => g.url)).toEqual([B, C, A]);
    expect(stored[0].floorplanSpot).toMatchObject({ x: 10, y: 20, angle: 90 });
    expect(stored[2].publicId).toBe('k/a');
  });

  it.each([
    ['a missing photo', [A, B]],
    ['a photo twice', [A, A, B]],
    ['an unknown photo', [A, B, 'https://evil.example/x.jpg']],
    ['not a list', 'a,b,c'],
  ])('refuses %s and changes nothing', async (_label, urls) => {
    const { t, url } = await seed();
    const res = await request(app).patch(url).set(auth(t.ownerToken)).send({ urls });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('GALLERY_ORDER_INVALID');
    expect((await DevelopmentUnit.findById(t.unit._id))!.gallery.map((g) => g.url)).toEqual([A, B, C]);
  });

  it('needs media.upload', async () => {
    const { t, url } = await seed();
    const agent = await addMember(t.devId, 'sales_agent');
    expect((await request(app).patch(url).set(auth(agent.token)).send({ urls: [C, B, A] })).status).toBe(403);
  });
});
