/**
 * The residence profile: specifications, construction milestones, payment
 * plan and nearby places. Checked by residenceProfile.ts on every save; the
 * public page reads them back.
 */
import request from 'supertest';
import {
  normalizeMilestones,
  normalizeNearby,
  normalizePaymentPlan,
  normalizeSpecifications,
} from '../../modules/residences/application/residenceProfile';
import { buildApp, setupDevelopment } from './helpers/explorerHarness';

const refusal = (fn: () => unknown): { code?: string; field?: string; params?: unknown } => {
  try {
    fn();
  } catch (e) {
    const err = e as { code?: string; details?: { field?: string; params?: unknown } };
    return { code: err.code, field: err.details?.field, params: err.details?.params };
  }
  throw new Error('expected a refusal');
};

describe('normalizeSpecifications', () => {
  it('keeps category and trimmed text; an empty list clears the field', () => {
    expect(normalizeSpecifications([{ category: 'windows', text: '  Triple-glazed PVC ' }])).toEqual([{ category: 'windows', text: 'Triple-glazed PVC' }]);
    expect(normalizeSpecifications([])).toBeUndefined();
    expect(normalizeSpecifications(null)).toBeUndefined();
  });

  it('names the exact row and field it refuses', () => {
    expect(refusal(() => normalizeSpecifications([{ category: 'windows', text: 'ok' }, { category: 'roof', text: 'x' }]))).toMatchObject({ code: 'FIELD_INVALID', field: 'specifications.1.category' });
    expect(refusal(() => normalizeSpecifications([{ category: 'windows', text: '' }]))).toMatchObject({ code: 'FIELD_REQUIRED', field: 'specifications.0.text' });
    expect(refusal(() => normalizeSpecifications([{ category: 'windows', text: 'x'.repeat(201) }]))).toMatchObject({ code: 'FIELD_TOO_LONG', params: { max: 200 } });
    expect(refusal(() => normalizeSpecifications(Array(31).fill({ category: 'other', text: 'x' })))).toMatchObject({ code: 'TOO_MANY_ITEMS', field: 'specifications' });
    expect(refusal(() => normalizeSpecifications('windows'))).toMatchObject({ code: 'FIELD_INVALID', field: 'specifications' });
  });
});

describe('normalizeMilestones', () => {
  const photos = ['https://media.test/a.jpg'];

  it('stores the first of the month, sorts by date and keeps only the residence’s own photos', () => {
    const out = normalizeMilestones(
      [
        { title: 'Roof', date: '2026-09', done: false },
        { title: 'Foundations', date: '2026-03-17', done: true, photoUrl: photos[0], note: 'On schedule' },
      ],
      photos
    );
    expect(out?.map((m) => [m.title, m.date.toISOString().slice(0, 10), m.done])).toEqual([
      ['Foundations', '2026-03-01', true],
      ['Roof', '2026-09-01', false],
    ]);
    expect(out?.[0]).toMatchObject({ photoUrl: photos[0], note: 'On schedule' });
  });

  it('refuses a bad month, a non-boolean "done" and a photo from elsewhere', () => {
    expect(refusal(() => normalizeMilestones([{ title: 'x', date: '2026-13' }], photos))).toMatchObject({ field: 'milestones.0.date' });
    expect(refusal(() => normalizeMilestones([{ title: 'x', date: '2026-01', done: 'yes' }], photos))).toMatchObject({ field: 'milestones.0.done' });
    expect(refusal(() => normalizeMilestones([{ title: 'x', date: '2026-01', photoUrl: 'https://evil.test/x.jpg' }], photos))).toMatchObject({ field: 'milestones.0.photoUrl' });
  });
});

describe('normalizePaymentPlan', () => {
  it('keeps whole percents that add up to 100', () => {
    expect(normalizePaymentPlan({ steps: [{ label: 'On signing', percent: 30 }, { label: 'At the roof', percent: '40' }, { label: 'Handover', percent: 30 }], note: 'No bank fees' })).toEqual({
      steps: [{ label: 'On signing', percent: 30 }, { label: 'At the roof', percent: 40 }, { label: 'Handover', percent: 30 }],
      note: 'No bank fees',
    });
    expect(normalizePaymentPlan({ steps: [] })).toBeUndefined();
  });

  it('says what the steps add up to when it is not 100', () => {
    expect(refusal(() => normalizePaymentPlan({ steps: [{ label: 'A', percent: 30 }, { label: 'B', percent: 60 }] }))).toEqual({ code: 'PAYMENT_PLAN_TOTAL', field: 'paymentPlan.steps', params: { total: 90 } });
    expect(refusal(() => normalizePaymentPlan({ steps: [{ label: 'A', percent: 12.5 }] }))).toMatchObject({ code: 'FIELD_RANGE', field: 'paymentPlan.steps.0.percent' });
  });
});

describe('normalizeNearby', () => {
  it('sorts by travel time and defaults to walking', () => {
    expect(normalizeNearby([{ kind: 'airport', minutes: 20, mode: 'drive' }, { kind: 'school', minutes: '5' }])).toEqual([
      { kind: 'school', minutes: 5, mode: 'walk' },
      { kind: 'airport', minutes: 20, mode: 'drive' },
    ]);
  });

  it('needs a name for "other", and a time from 1 to 240 minutes', () => {
    expect(refusal(() => normalizeNearby([{ kind: 'other', minutes: 5 }]))).toMatchObject({ code: 'FIELD_REQUIRED', field: 'nearby.0.name' });
    expect(refusal(() => normalizeNearby([{ kind: 'park', minutes: 0 }]))).toMatchObject({ code: 'FIELD_RANGE', params: { min: 1, max: 240 } });
    expect(refusal(() => normalizeNearby([{ kind: 'park', minutes: 5, mode: 'fly' }]))).toMatchObject({ field: 'nearby.0.mode' });
  });
});

describe('the residence profile through the API', () => {
  const app = buildApp();

  it('the owner saves it, buyers read it, and a bad value is refused with its field', async () => {
    const t = await setupDevelopment({ published: true });
    const dash = `/api/dashboard/developments/${t.devEnc}`;
    const auth = { Authorization: `Bearer ${t.ownerToken}` };

    const bad = await request(app).patch(dash).set(auth).send({ paymentPlan: { steps: [{ label: 'All', percent: 99 }] } });
    expect(bad.status).toBe(400);
    expect(bad.body).toMatchObject({ code: 'PAYMENT_PLAN_TOTAL', details: { field: 'paymentPlan.steps', params: { total: 99 } } });

    const ok = await request(app).patch(dash).set(auth).send({
      specifications: [{ category: 'heating', text: 'Underfloor heating' }],
      milestones: [{ title: 'Foundations', date: '2026-03', done: true }],
      paymentPlan: { steps: [{ label: 'On signing', percent: 30 }, { label: 'Handover', percent: 70 }] },
      nearby: [{ kind: 'centre', minutes: 10, mode: 'drive' }],
    });
    expect(ok.status).toBe(200);

    const pub = await request(app).get(`/api/developments/${t.dev.slug}`);
    expect(pub.body.development).toMatchObject({
      specifications: [{ category: 'heating', text: 'Underfloor heating' }],
      milestones: [{ title: 'Foundations', done: true, date: '2026-03-01T00:00:00.000Z' }],
      paymentPlan: { steps: [{ label: 'On signing', percent: 30 }, { label: 'Handover', percent: 70 }] },
      nearby: [{ kind: 'centre', minutes: 10, mode: 'drive' }],
    });

    const cleared = await request(app).patch(dash).set(auth).send({ nearby: [] });
    expect(cleared.status).toBe(200);
    expect(cleared.body.development.nearby).toBeUndefined();
  });

  it('a signed-out request cannot change it', async () => {
    const t = await setupDevelopment({ published: true });
    const res = await request(app).patch(`/api/dashboard/developments/${t.devEnc}`).send({ nearby: [{ kind: 'park', minutes: 3 }] });
    expect(res.status).toBe(401);
  });
});
