import { describe, it, expect } from 'vitest';
import { isMissingAchievements } from '../domain/achievement';

describe('achievement rules', () => {
  it('treats forbidden and not found as an empty list, anything else as an error', () => {
    expect(isMissingAchievements(403)).toBe(true);
    expect(isMissingAchievements(404)).toBe(true);
    expect(isMissingAchievements(500)).toBe(false);
    expect(isMissingAchievements(undefined)).toBe(false);
  });
});
