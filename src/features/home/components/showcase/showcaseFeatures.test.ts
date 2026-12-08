import { describe, it, expect } from 'vitest';
import { SHOWCASE_FEATURES, SHOWCASE_STEP_PATHS } from './showcaseFeatures';

const KNOWN_PAGES = ['/search', '/inbox', '/valuation', '/mortgage-calculator', '/subscribe', '/agents', '/how-it-works/buyers'];

describe('showcase features', () => {
  it('lead only to pages the app has', () => {
    const targets = [...SHOWCASE_FEATURES.flatMap((f) => (f.action.kind === 'page' ? [f.action.path] : [])), ...SHOWCASE_STEP_PATHS];
    targets.forEach((path) => expect(KNOWN_PAGES).toContain(path));
  });

  it('opens search in AI mode for AI search and on the map for the 3D map', () => {
    const byId = Object.fromEntries(SHOWCASE_FEATURES.map((f) => [f.id, f.action]));
    expect(byId.aiSearch).toMatchObject({ search: { searchMode: 'ai' } });
    expect(byId['3dMap']).toMatchObject({ search: { mobileView: 'map' } });
    expect(byId.languages).toEqual({ kind: 'language' });
  });

  it('has one tile per feature', () => {
    expect(new Set(SHOWCASE_FEATURES.map((f) => f.id)).size).toBe(SHOWCASE_FEATURES.length);
  });
});
