process.env.SKIP_TEST_DB = 'true';

/**
 * `resolveTotalArea` — the backend's copy of the total-area backfill.
 *
 * Mirrors `src/tests/property-area.test.ts` on the client. The schema
 * requires `sqft`, so a listing whose seller filled an apartment's gross and
 * net area (or a villa's plot and build) and left the separate total-area box
 * empty used to be stored with `sqft: 0` — a real measurement on the record,
 * printed as "0 m²" on every page that read it. `Property.ts`'s pre-validate
 * hook calls this on every write; these tests pin what it should compute.
 */

import { resolveBuiltArea, resolveTotalArea } from '../config/propertyArea';

describe('resolveTotalArea', () => {
  it('prefers the breakdown over a stored total that disagrees with it', () => {
    // The seller is shown gross and net, never the plain total, so the plain
    // total cannot outrank them — and the pages resolve the same way.
    expect(resolveTotalArea('apartment', { sqft: 79, grossArea: 101 })).toBe(101);
  });

  it('keeps the stored total where there is no breakdown to prefer', () => {
    expect(resolveTotalArea('apartment', { sqft: 79 })).toBe(79);
    expect(resolveTotalArea('parking', { sqft: 18 })).toBe(18);
  });

  it("backfills an apartment's total area from gross, then net", () => {
    expect(resolveTotalArea('apartment', { sqft: 0, grossArea: 101.5, netArea: 87.25 })).toBe(101.5);
    expect(resolveTotalArea('apartment', { sqft: 0, netArea: 87.25 })).toBe(87.25);
  });

  it("prefers a villa's whole plot over its built area", () => {
    expect(resolveTotalArea('villa', { sqft: 0, landArea: 5550.5, buildingArea: 220 })).toBe(5550.5);
    expect(resolveTotalArea('luxury-villa', { sqft: 0, buildingArea: 516 })).toBe(516);
  });

  it('describes a house by the same pair as a villa', () => {
    expect(resolveTotalArea('house', { sqft: 0, landArea: 600, buildingArea: 140 })).toBe(600);
    expect(resolveTotalArea('house', { sqft: 0, buildingArea: 140 })).toBe(140);
  });

  it("backfills a shop's total area from its open-plan floor", () => {
    expect(resolveTotalArea('commercial', { sqft: 0, openPlanArea: 102.5 })).toBe(102.5);
  });

  it('has nothing to backfill from for a parking space or a plot of land', () => {
    expect(resolveTotalArea('house', { sqft: 0 })).toBe(0);
    expect(resolveTotalArea('parking', { sqft: 0, parking: 2 })).toBe(0);
    expect(resolveTotalArea('land', { sqft: 0, landArea: 400 })).toBe(0);
  });

  it('ignores a negative or non-numeric breakdown value', () => {
    expect(resolveTotalArea('apartment', { sqft: 0, grossArea: -5 })).toBe(0);
    expect(resolveTotalArea('apartment', { sqft: 0, grossArea: 'a lot' })).toBe(0);
  });
});

describe('resolveBuiltArea (what a price per m² is worked out on)', () => {
  it('has none for a plot of land or a parking space', () => {
    expect(resolveBuiltArea('land', { sqft: 600 })).toBe(0);
    expect(resolveBuiltArea('parking', { sqft: 18 })).toBe(0);
  });

  it('measures a house without its plot', () => {
    expect(resolveBuiltArea('house', { sqft: 1100, landArea: 1100, buildingArea: 120 })).toBe(120);
    // Only the plot is known: the stored total was filled in from it.
    expect(resolveBuiltArea('house', { sqft: 1100, landArea: 1100 })).toBe(0);
    expect(resolveBuiltArea('house', { sqft: 120, landArea: 1100 })).toBe(120);
  });

  it('is the total area for everything else', () => {
    expect(resolveBuiltArea('apartment', { sqft: 60, grossArea: 70, netArea: 60 })).toBe(70);
    expect(resolveBuiltArea('house', { sqft: 95 })).toBe(95);
    expect(resolveBuiltArea('apartment', {})).toBe(0);
  });
});
