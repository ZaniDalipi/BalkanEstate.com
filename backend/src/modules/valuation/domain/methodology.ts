/**
 * Which valuation method applies to a property category, and what it compares.
 *
 * Categories without a defensible automated method return `unsupported`, with
 * a reason the UI can show. Commercial assets need an income approach (rent,
 * operating costs, capitalisation rates); the platform holds none of that
 * evidence yet, so they are not estimated rather than priced like flats.
 */

export const SUBJECT_TYPES = [
  'apartment', 'house', 'villa', 'luxury-villa', 'residential-land', 'agricultural-land',
  'commercial', 'office', 'retail', 'warehouse', 'parking', 'other',
] as const;
export type SubjectType = (typeof SUBJECT_TYPES)[number];

export const isSubjectType = (v: unknown): v is SubjectType =>
  typeof v === 'string' && (SUBJECT_TYPES as readonly string[]).includes(v);

export type MethodologyId =
  | 'apartment-ppsqm'
  | 'house-building-ppsqm'
  | 'luxury-ppsqm'
  | 'land-ppsqm';

export type Methodology =
  | {
      supported: true;
      id: MethodologyId;
      /** Listing types that may serve as comparables; first is the exact match. */
      comparableTypes: readonly string[];
      /** The area every comparable must be measured on. */
      areaBasis: 'internal-or-total' | 'building' | 'land';
      /** Allowed ratio between subject and comparable area. */
      areaRatio: readonly [number, number];
      /** Multiplier on search radii: sparse segments look further. */
      radiusScale: number;
      /** Plausible EUR/m² bounds; outside them a record is a data error. */
      ppsqmBounds: readonly [number, number];
    }
  | { supported: false; reason: 'income-approach-required' | 'no-methodology' | 'insufficient-category-data' };

export function methodologyFor(type: SubjectType): Methodology {
  switch (type) {
    case 'apartment':
      return { supported: true, id: 'apartment-ppsqm', comparableTypes: ['apartment'], areaBasis: 'internal-or-total', areaRatio: [0.5, 2], radiusScale: 1, ppsqmBounds: [150, 20_000] };
    case 'house':
    case 'villa':
      return { supported: true, id: 'house-building-ppsqm', comparableTypes: type === 'house' ? ['house', 'villa'] : ['villa', 'house'], areaBasis: 'building', areaRatio: [0.5, 2], radiusScale: 1.5, ppsqmBounds: [100, 20_000] };
    case 'luxury-villa':
      return { supported: true, id: 'luxury-ppsqm', comparableTypes: ['luxury-villa', 'villa'], areaBasis: 'building', areaRatio: [0.4, 2.5], radiusScale: 2.5, ppsqmBounds: [500, 40_000] };
    case 'residential-land':
      return { supported: true, id: 'land-ppsqm', comparableTypes: ['land'], areaBasis: 'land', areaRatio: [0.25, 4], radiusScale: 2, ppsqmBounds: [2, 5_000] };
    case 'agricultural-land':
      return { supported: false, reason: 'insufficient-category-data' };
    case 'commercial':
    case 'office':
    case 'retail':
    case 'warehouse':
      return { supported: false, reason: 'income-approach-required' };
    default:
      return { supported: false, reason: 'no-methodology' };
  }
}
