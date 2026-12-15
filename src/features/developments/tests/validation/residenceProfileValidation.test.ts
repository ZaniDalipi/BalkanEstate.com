import { describe, expect, it } from 'vitest';
import { paymentTotal, validateMilestones, validateNearby, validatePaymentPlan, validateSpecifications } from '../../domain/validation/residenceProfileValidation';

describe('residence profile validation (mirrors the server)', () => {
  it('specifications need a category and a text up to 200 characters', () => {
    expect(validateSpecifications([{ category: 'windows', text: 'PVC' }])).toEqual({});
    expect(validateSpecifications([{ category: '', text: ' ' }, { category: 'heating', text: 'x'.repeat(201) }])).toEqual({
      'specifications.0.category': 'profile.errors.pick',
      'specifications.0.text': 'profile.errors.required',
      'specifications.1.text': 'profile.errors.tooLong',
    });
  });

  it('milestones need a title and a month', () => {
    expect(validateMilestones([{ title: 'Roof', date: '2026-09', done: false, note: '', photoUrl: '' }])).toEqual({});
    expect(validateMilestones([{ title: '', date: '2026-13', done: false, note: '', photoUrl: '' }])).toEqual({
      'milestones.0.title': 'profile.errors.required',
      'milestones.0.date': 'profile.errors.month',
    });
  });

  it('a payment plan adds up to exactly 100%, in whole percents', () => {
    const steps = (...p: string[]) => p.map((percent, i) => ({ label: `Step ${i + 1}`, percent }));
    expect(validatePaymentPlan(steps('30', '40', '30'), '')).toEqual({});
    expect(validatePaymentPlan(steps('30', '60'), '')).toEqual({ 'paymentPlan.steps': 'profile.errors.total' });
    // A half-typed percent is reported on its own row, not as a wrong total.
    expect(validatePaymentPlan(steps('30', '12.5'), '')).toEqual({ 'paymentPlan.steps.1.percent': 'profile.errors.percent' });
    expect(validatePaymentPlan([], '')).toEqual({});
    expect(paymentTotal(steps('30', 'x', '45'))).toBe(75);
  });

  it('a place nearby needs a kind, a name for "other", and 1–240 minutes', () => {
    expect(validateNearby([{ kind: 'school', name: '', minutes: '5', mode: 'walk' }])).toEqual({});
    expect(validateNearby([{ kind: 'other', name: '', minutes: '0', mode: 'walk' }])).toEqual({
      'nearby.0.name': 'profile.errors.required',
      'nearby.0.minutes': 'profile.errors.minutes',
    });
  });
});
