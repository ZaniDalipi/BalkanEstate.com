/** Zones: a resort's villas are units of a zone, kept on one level made for them, with no floor step. */
import request from 'supertest';
import DevelopmentBuilding from '../../models/DevelopmentBuilding';
import DevelopmentFloor from '../../models/DevelopmentFloor';
import DevelopmentUnit from '../../models/DevelopmentUnit';
import { buildApp, setupDevelopment } from './helpers/explorerHarness';

const app = buildApp();
const DASH = '/api/dashboard/developments';

const harness = async () => {
  const t = await setupDevelopment();
  const post = (path: string, body: object) =>
    request(app).post(`${DASH}/${t.devEnc}/${path}`).set({ Authorization: `Bearer ${t.ownerToken}` }).send(body);
  const zone = async (name = 'Villas – Phase 1') => {
    const res = await post('buildings', { name, kind: 'zone' });
    expect(res.status).toBe(201);
    return res.body.building as { id?: string; _id?: string; kind: string };
  };
  return { t, post, zone };
};

const idOf = (b: { id?: string; _id?: string }) => b.id ?? b._id;

describe('building zones', () => {
  it('saves the kind and defaults to a building', async () => {
    const { t, post, zone } = await harness();
    const z = await zone();
    expect(z.kind).toBe('zone');
    expect(await DevelopmentBuilding.findOne({ developmentId: t.devId, name: 'Villas – Phase 1' }).lean()).toMatchObject({ kind: 'zone' });
    const plain = await post('buildings', { name: 'Block B' });
    expect(plain.body.building.kind).toBe('building');
  });

  it('refuses an unknown kind', async () => {
    const { post } = await harness();
    const res = await post('buildings', { name: 'Odd', kind: 'tower' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'FIELD_INVALID' });
  });

  it('adds villas to a zone without a floor, all on one level it makes once', async () => {
    const { t, post, zone } = await harness();
    const z = await zone();
    const first = await post('units', { buildingId: idOf(z), unitNumber: 'V1', unitType: 'villa' });
    const second = await post('units', { buildingId: idOf(z), unitNumber: 'V2', unitType: 'villa' });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    const building = await DevelopmentBuilding.findOne({ developmentId: t.devId, name: 'Villas – Phase 1' }).lean();
    const levels = await DevelopmentFloor.find({ buildingId: building?._id }).lean();
    expect(levels).toHaveLength(1);
    expect(levels[0]).toMatchObject({ level: 0, kind: 'ground', label: 'Ground floor' });
    const units = await DevelopmentUnit.find({ buildingId: building?._id }).lean();
    expect(units.map((u) => String(u.floorId))).toEqual([String(levels[0]._id), String(levels[0]._id)]);
  });

  it('keeps unit numbers unique within a zone', async () => {
    const { post, zone } = await harness();
    const z = await zone();
    await post('units', { buildingId: idOf(z), unitNumber: 'V1', unitType: 'villa' });
    const dup = await post('units', { buildingId: idOf(z), unitNumber: 'V1', unitType: 'villa' });
    expect(dup.body).toMatchObject({ code: 'UNIT_NUMBER_TAKEN' });
  });

  it('refuses floors on a zone', async () => {
    const { post, zone } = await harness();
    const z = await zone();
    const res = await post('floors', { buildingId: idOf(z), label: 'Floor 1', level: 1 });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'ZONE_HAS_NO_FLOORS' });
  });

  it('still needs a floor for a unit in an ordinary building', async () => {
    const { t, post } = await harness();
    const res = await post('units', { buildingId: t.enc(t.building._id), unitNumber: 'X1', unitType: 'apartment' });
    expect(res.status).toBe(400);
    expect(await DevelopmentUnit.countDocuments({ developmentId: t.devId, unitNumber: 'X1' })).toBe(0);
  });
});
