import { describe, expect, it } from 'vitest';
import { activityIcon } from '@/src/features/admin/domain/dashboardActivity';

describe('activityIcon', () => {
  it('maps each activity type to its picture, and anything else to the clock', () => {
    expect(['user', 'property', 'inquiry', 'verification', 'discount', 'other', ''].map(activityIcon))
      .toEqual(['user', 'home', 'envelope', 'docCheck', 'ticket', 'clock', 'clock']);
  });
});
