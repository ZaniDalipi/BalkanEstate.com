import { describe, expect, it } from 'vitest';
import { nextFeaturedIndex, prevFeaturedIndex } from '@/src/features/map/domain/featuredRotation';
import { tierConfigFor } from '@/src/features/map/presentation/components/markers/agent-avatar/tierConfig';

describe('featuredRotation', () => {
  it('wraps round both ways', () => {
    expect([0, 1, 2].map(i => nextFeaturedIndex(i, 3))).toEqual([1, 2, 0]);
    expect([0, 1, 2].map(i => prevFeaturedIndex(i, 3))).toEqual([2, 0, 1]);
  });

  it('a tier look, featured when missing or unknown', () => {
    expect(tierConfigFor('premium').label).toBe('Premium');
    expect([tierConfigFor(undefined).label, tierConfigFor('gold').label]).toEqual(['Featured', 'Featured']);
  });
});
