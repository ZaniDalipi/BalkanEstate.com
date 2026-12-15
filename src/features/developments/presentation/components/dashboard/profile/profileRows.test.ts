import { describe, expect, it } from 'vitest';
import type { Development } from '../../../../domain/types';
import { milestonePayload, milestoneRows, nearbyPayload, nearbyRows, paymentPayload, paymentRows, specPayload, specRows, toMonth } from './profileRows';

const dev = {
  specifications: [{ category: 'windows', text: 'PVC' }],
  milestones: [{ title: 'Foundations', date: '2026-03-01T00:00:00.000Z', done: true, photoUrl: 'https://media.test/a.jpg' }],
  paymentPlan: { steps: [{ label: 'Signing', percent: 30 }, { label: 'Handover', percent: 70 }], note: 'No fees' },
  nearby: [{ kind: 'school', minutes: 5, mode: 'walk' }],
} as unknown as Development;

describe('profile rows', () => {
  it('turn a residence into rows and back without changing it', () => {
    expect(specPayload(specRows(dev)).specifications).toEqual(dev.specifications);
    expect(milestonePayload(milestoneRows(dev)).milestones).toEqual([{ title: 'Foundations', date: '2026-03', done: true, photoUrl: 'https://media.test/a.jpg' }]);
    const p = paymentRows(dev);
    expect(paymentPayload(p.steps, p.note).paymentPlan).toEqual(dev.paymentPlan);
    expect(nearbyPayload(nearbyRows(dev)).nearby).toEqual(dev.nearby);
  });

  it('a residence without a profile gives empty editors', () => {
    const empty = {} as Development;
    expect(specRows(empty)).toEqual([]);
    expect(paymentRows(empty)).toEqual({ steps: [], note: '' });
  });

  it('reads the stored month in UTC', () => {
    expect(toMonth('2026-12-01T00:00:00.000Z')).toBe('2026-12');
    expect(toMonth('nonsense')).toBe('');
  });
});
