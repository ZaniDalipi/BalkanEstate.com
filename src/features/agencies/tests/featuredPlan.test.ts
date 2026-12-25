import { describe, expect, it } from 'vitest';
import {
  daysLeftColor, featuredStatusColor, featuredStatusIcon, formatPlanDate, planProgress, progressBarColor,
} from '@/src/features/agencies/domain/featuredPlan';

describe('featuredPlan', () => {
  it('colours and icons by status', () => {
    expect(featuredStatusColor('trial')).toBe('bg-blue-100 text-blue-800 border-blue-200');
    expect(featuredStatusColor('past_due')).toBe('bg-yellow-100 text-yellow-800 border-yellow-200');
    expect(['active', 'trial', 'expired', 'canceled', 'past_due'].map(featuredStatusIcon))
      .toEqual(['check', 'check', 'xmark', 'xmark', 'clock']);
  });

  it('measures the period: days left rounded up, the share left within 0–100%', () => {
    const now = new Date('2024-06-21T12:00:00Z');
    const p = planProgress('2024-06-01T00:00:00Z', '2024-07-01T00:00:00Z', now);
    expect([p.daysRemaining, p.totalDays]).toEqual([10, 30]);
    expect(p.progressPercentage).toBeCloseTo(33.33, 2);
    expect(planProgress('2024-06-01T00:00:00Z', '2024-06-10T00:00:00Z', now).progressPercentage).toBe(0);
    expect(planProgress('2024-06-10T00:00:00Z', '2024-06-10T00:00:00Z', now).progressPercentage).toBe(0);
  });

  it('colours the bar and the days left', () => {
    expect([8, 7, 4, 3].map(progressBarColor)).toEqual(['bg-green-500', 'bg-yellow-500', 'bg-yellow-500', 'bg-red-500']);
    expect([3, 7, 8].map(daysLeftColor)).toEqual(['text-red-600 ', 'text-yellow-600', 'text-green-600']);
    expect(formatPlanDate('2024-06-21T12:00:00Z')).toBe('Jun 21, 2024');
  });
});
