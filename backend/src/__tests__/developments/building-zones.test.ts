/** Zones: a resort's villas are units of a zone, kept on one level made for them, with no floor step. */
import request from 'supertest';
import DevelopmentBuilding from '../../modules/residences/infrastructure/models/DevelopmentBuilding';
import DevelopmentFloor from '../../modules/residences/infrastructure/models/DevelopmentFloor';
import DevelopmentUnit from '../../modules/residences/infrastructure/models/DevelopmentUnit';
import DevelopmentAuditLog from '../../modules/residences/infrastructure/models/DevelopmentAuditLog';
import { decideKindChange } from '../../modules/residences/application/buildingKind';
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
  const patch = (buildingId: string, body: object) =>
    request(app).patch(`${DASH}/${t.devEnc}/buildings/${buildingId}`).set({ Authorization: `Bearer ${t.ownerToken}` }).send(body);
  return { t, post, patch, zone };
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

describe('switching between zone and building', () => {
  it('decides the change from the floors it has (pure)', () => {
    expect(decideKindChange('building', 'zone', 0)).toBe('zone');
    expect(decideKindChange('building', 'zone', 1)).toBe('zone');
    expect(() => decideKindChange('building', 'zone', 2)).toThrow(expect.objectContaining({ code: 'ZONE_NEEDS_ONE_LEVEL' }));
    expect(decideKindChange('zone', 'building', 1)).toBe('building');
    expect(decideKindChange(undefined, 'building', 5)).toBe('building');
    expect(() => decideKindChange('building', 'tower', 0)).toThrow(expect.objectContaining({ code: 'FIELD_INVALID' }));
  });

  it('turns a building with one floor into a zone that reuses that floor, and records it', async () => {
    const { t, post, patch } = await harness();
    const created = await post('buildings', { name: 'Villa 7' });
    const id = idOf(created.body.building) as string;
    const floor = await post('floors', { buildingId: id, label: 'Ground floor', level: 0, kind: 'ground' });
    expect(floor.status).toBe(201);

    const res = await patch(id, { kind: 'zone' });
    expect(res.status).toBe(200);
    expect(res.body.building.kind).toBe('zone');
    const villa = await post('units', { buildingId: id, unitNumber: 'V7', unitType: 'villa' });
    expect(villa.status).toBe(201);
    const building = await DevelopmentBuilding.findOne({ developmentId: t.devId, name: 'Villa 7' }).lean();
    expect(await DevelopmentFloor.countDocuments({ buildingId: building?._id })).toBe(1);
    expect(await DevelopmentAuditLog.countDocuments({ developmentId: t.devId, action: 'building.update' })).toBe(1);
  });

  it('refuses to make a zone of a building with several floors, and changes nothing', async () => {
    const { t, patch } = await harness();
    const before = await DevelopmentFloor.countDocuments({ buildingId: t.building._id });
    expect(before).toBeGreaterThan(1);
    const res = await patch(t.enc(t.building._id), { kind: 'zone' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'ZONE_NEEDS_ONE_LEVEL' });
    expect(await DevelopmentBuilding.findById(t.building._id).lean()).toMatchObject({ kind: 'building' });
  });

  it('turns a zone back into a building that takes floors again', async () => {
    const { post, patch, zone } = await harness();
    const z = await zone();
    await post('units', { buildingId: idOf(z), unitNumber: 'V1', unitType: 'villa' });
    const res = await patch(idOf(z) as string, { kind: 'building' });
    expect(res.status).toBe(200);
    expect(res.body.building.kind).toBe('building');
    const floor = await post('floors', { buildingId: idOf(z), label: 'Floor 1', level: 1 });
    expect(floor.status).toBe(201);
  });

  it('refuses an unknown kind on update', async () => {
    const { t, patch } = await harness();
    const res = await patch(t.enc(t.building._id), { kind: 'tower' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'FIELD_INVALID' });
  });
});
