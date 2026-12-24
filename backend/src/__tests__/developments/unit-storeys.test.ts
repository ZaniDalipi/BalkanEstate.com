/** Storeys: a home's own storeys (a two-storey villa) are saved on the unit, 1 to 10, checked on create and update. */
import request from 'supertest';
import DevelopmentUnit from '../../modules/residences/infrastructure/models/DevelopmentUnit';
import { checkUnitStoreys, isUnitStoreys } from '../../modules/residences/application/unitStoreys';
import { buildApp, setupDevelopment } from './helpers/explorerHarness';

const app = buildApp();
const DASH = '/api/dashboard/developments';

const harness = async () => {
  const t = await setupDevelopment();
  const auth = { Authorization: `Bearer ${t.ownerToken}` };
  const post = (path: string, body: object) => request(app).post(`${DASH}/${t.devEnc}/${path}`).set(auth).send(body);
  const patchUnit = (id: string, body: object) =>
    request(app).patch(`${DASH}/${t.devEnc}/units/${id}`).set(auth).send(body);
  const villa = async (storeys?: unknown) => {
    const z = await post('buildings', { name: 'Villas', kind: 'zone' });
    const b = z.body.building as { id?: string; _id?: string };
    return post('units', { buildingId: b.id ?? b._id, unitNumber: 'V1', unitType: 'villa', storeys });
  };
  return { t, patchUnit, villa };
};

describe('unit storeys', () => {
  it('accepts whole numbers from 1 to 10 only', () => {
    expect(isUnitStoreys(1)).toBe(true);
    expect(isUnitStoreys(10)).toBe(true);
    for (const v of [0, 11, 1.5, '2', NaN]) expect(isUnitStoreys(v)).toBe(false);
    expect(checkUnitStoreys(undefined)).toBeUndefined();
    expect(() => checkUnitStoreys(0)).toThrow('storeys must be a whole number from 1 to 10');
  });

  it('saves a two-storey villa', async () => {
    const { t, villa } = await harness();
    const res = await villa(2);
    expect(res.status).toBe(201);
    expect(await DevelopmentUnit.findOne({ developmentId: t.devId, unitNumber: 'V1' }).lean()).toMatchObject({ storeys: 2 });
  });

  it('refuses a number of storeys out of range when creating', async () => {
    const { villa } = await harness();
    for (const bad of [0, 11, 2.5, 'two']) {
      const res = await villa(bad);
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ code: 'FIELD_RANGE', details: { field: 'storeys', params: { min: 1, max: 10 } } });
    }
  });

  it('changes and clears storeys, refusing bad values', async () => {
    const { t, patchUnit } = await harness();
    const id = t.enc(t.unit._id);
    expect((await patchUnit(id, { storeys: 3 })).status).toBe(200);
    expect(await DevelopmentUnit.findById(t.unit._id).lean()).toMatchObject({ storeys: 3 });
    const bad = await patchUnit(id, { storeys: 0 });
    expect(bad.status).toBe(400);
    expect(bad.body).toMatchObject({ code: 'FIELD_RANGE', details: { field: 'storeys' } });
    expect((await patchUnit(id, { storeys: null })).status).toBe(200);
    expect((await DevelopmentUnit.findById(t.unit._id).lean())?.storeys).toBeUndefined();
  });
});
