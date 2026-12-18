import { describe, expect, it } from 'vitest';
import { MAX_RESTING_LIGHTS, arcsWithLights, coverageArcs, isLitArc } from '../../domain/coverageArcs';
import { COVERAGE_LINKS } from '../../domain/explorerCountries';
import { countryGeometry } from '../../data/balkanMap';
import type { Point } from '../../domain/mapProjection';

const anchors: Record<string, Point> = {};
for (const code of new Set(COVERAGE_LINKS.flat())) { const g = countryGeometry(code); if (g) anchors[code] = g.anchor; }

describe('coverageArcs', () => {
  it('draws one curve per coverage link whose two countries are on the map', () => {
    expect(coverageArcs(anchors)).toHaveLength(COVERAGE_LINKS.length);
    expect(coverageArcs({})).toEqual([]);
  });

  it('keeps every link lit with nothing in focus, and only the focused country\'s otherwise', () => {
    const arcs = coverageArcs(anchors);
    expect(arcs.every((arc) => isLitArc(arc, null))).toBe(true);
    const mk = arcs.filter((arc) => isLitArc(arc, 'MK'));
    expect(mk.length).toBeGreaterThan(0);
    expect(mk.every((arc) => arc.a === 'MK' || arc.b === 'MK')).toBe(true);
  });

  it('runs a few lights at rest, and the focused country\'s lights when one is in focus', () => {
    const arcs = coverageArcs(anchors);
    expect(arcsWithLights(arcs, null)).toHaveLength(MAX_RESTING_LIGHTS);
    expect(arcsWithLights(arcs, 'MK')).toEqual(arcs.filter((arc) => isLitArc(arc, 'MK')));
  });
});
