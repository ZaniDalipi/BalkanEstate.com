/**
 * The valuation wizard as data: which steps exist, which fields each property
 * type asks for, and when a step is complete. Unknown is a valid answer
 * everywhere except the few fields the method cannot do without.
 */

import type { LocationPrecision, SubjectType } from './valuationV2Types';

export const WIZARD_STEPS = ['location', 'type', 'details', 'intent'] as const;
export type WizardStep = (typeof WIZARD_STEPS)[number];

export type TriState = boolean | null;

export interface WizardDraft {
  countryCode: string;
  city: string;
  neighbourhood: string;
  address: string;
  lat: number | null;
  lng: number | null;
  /** True once the user placed the pin themselves (a picked neighbourhood only moves it to its centre). */
  pinned: boolean;
  precision: LocationPrecision;
  propertyType: SubjectType | null;
  areaSqm: string;
  landAreaSqm: string;
  bedrooms: string;
  bathrooms: string;
  floor: string;
  totalFloors: string;
  yearBuilt: string;
  renovationYear: string;
  condition: string;
  hasElevator: TriState;
  hasParking: TriState;
  hasBalcony: TriState;
  hasGarden: TriState;
  hasPool: TriState;
  views: string[] | null;
  sellingIntent: string;
}

export const EMPTY_DRAFT: WizardDraft = {
  countryCode: '', city: '', neighbourhood: '', address: '', lat: null, lng: null, pinned: false, precision: 'city',
  propertyType: null, areaSqm: '', landAreaSqm: '', bedrooms: '', bathrooms: '', floor: '', totalFloors: '',
  yearBuilt: '', renovationYear: '', condition: '', hasElevator: null, hasParking: null, hasBalcony: null,
  hasGarden: null, hasPool: null, views: null, sellingIntent: '',
};

export type DetailField =
  | 'areaSqm' | 'landAreaSqm' | 'bedrooms' | 'bathrooms' | 'floor' | 'totalFloors' | 'yearBuilt' | 'renovationYear'
  | 'condition' | 'hasElevator' | 'hasParking' | 'hasBalcony' | 'hasGarden' | 'hasPool' | 'views';

const BUILDING: DetailField[] = ['areaSqm', 'bedrooms', 'bathrooms', 'yearBuilt', 'renovationYear', 'condition', 'hasParking', 'views'];

/** Fields relevant to a property type, in display order. */
export function fieldsFor(type: SubjectType | null): DetailField[] {
  switch (type) {
    case 'apartment':
      return [...BUILDING, 'floor', 'totalFloors', 'hasElevator', 'hasBalcony'];
    case 'house':
    case 'villa':
    case 'luxury-villa':
      return [...BUILDING, 'landAreaSqm', 'totalFloors', 'hasGarden', 'hasPool'];
    case 'residential-land':
    case 'agricultural-land':
      return ['landAreaSqm', 'views'];
    case null:
      return [];
    default:
      return ['areaSqm', 'floor', 'yearBuilt', 'condition', 'hasParking'];
  }
}

/** Types the engine can estimate automatically; the rest get an honest explanation instead. */
export const AUTOMATED_TYPES: ReadonlySet<SubjectType> = new Set(['apartment', 'house', 'villa', 'luxury-villa', 'residential-land']);

export interface StepError { field: string; key: string; fallback: string }

const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));

export function validateStep(step: WizardStep, d: WizardDraft, nowYear: number): StepError | null {
  if (step === 'location') {
    if (!d.countryCode) return { field: 'countryCode', key: 'v2.errors.country', fallback: 'Choose a country' };
    if (!d.city.trim()) return { field: 'city', key: 'v2.errors.city', fallback: 'Choose a city' };
    return null;
  }
  if (step === 'type') return d.propertyType ? null : { field: 'propertyType', key: 'v2.errors.type', fallback: 'Choose a property type' };
  if (step === 'details') {
    const fields = fieldsFor(d.propertyType);
    const isLand = d.propertyType === 'residential-land' || d.propertyType === 'agricultural-land';
    const area = num(isLand ? d.landAreaSqm : d.areaSqm);
    if (area === null || !Number.isFinite(area) || area <= 0) {
      return { field: isLand ? 'landAreaSqm' : 'areaSqm', key: 'v2.errors.area', fallback: 'Enter the area in m²' };
    }
    if (d.propertyType === 'apartment' && area > 2000) return { field: 'areaSqm', key: 'v2.errors.areaUnit', fallback: 'That is very large for an apartment — is it in m²?' };
    const year = num(d.yearBuilt);
    if (fields.includes('yearBuilt') && year !== null && (!Number.isInteger(year) || year < 1700 || year > nowYear + 5)) {
      return { field: 'yearBuilt', key: 'v2.errors.year', fallback: 'Enter a valid year' };
    }
    const reno = num(d.renovationYear);
    if (reno !== null && (!Number.isInteger(reno) || reno > nowYear || (year !== null && reno < year))) {
      return { field: 'renovationYear', key: 'v2.errors.renovation', fallback: 'Renovation must be after construction' };
    }
    const floor = num(d.floor);
    const top = num(d.totalFloors);
    if (floor !== null && top !== null && floor > top) return { field: 'floor', key: 'v2.errors.floor', fallback: 'Floor cannot be above the top floor' };
    return null;
  }
  return null;
}

const toNum = (s: string): number | undefined => { const n = num(s); return n === null || !Number.isFinite(n) ? undefined : n; };

/** The request body for POST /valuations/v2. Unknowns are sent as null, never false. */
export function toRequestBody(d: WizardDraft, language: string): Record<string, unknown> {
  const fields = new Set(fieldsFor(d.propertyType));
  const pick = <T,>(f: DetailField, v: T) => (fields.has(f) ? v : undefined);
  return {
    location: {
      countryCode: d.countryCode, city: d.city.trim(), neighbourhood: d.neighbourhood.trim() || undefined,
      address: d.address.trim() || undefined,
      lat: d.lat ?? undefined, lng: d.lng ?? undefined,
      precision: d.lat === null ? 'city' : d.precision,
    },
    propertyType: d.propertyType,
    details: {
      areaSqm: pick('areaSqm', toNum(d.areaSqm)), landAreaSqm: pick('landAreaSqm', toNum(d.landAreaSqm)),
      bedrooms: pick('bedrooms', toNum(d.bedrooms)), bathrooms: pick('bathrooms', toNum(d.bathrooms)),
      floor: pick('floor', toNum(d.floor)), totalFloors: pick('totalFloors', toNum(d.totalFloors)),
      yearBuilt: pick('yearBuilt', toNum(d.yearBuilt)), renovationYear: pick('renovationYear', toNum(d.renovationYear)),
      condition: pick('condition', d.condition || null),
      hasElevator: pick('hasElevator', d.hasElevator), hasParking: pick('hasParking', d.hasParking),
      hasBalcony: pick('hasBalcony', d.hasBalcony), hasGarden: pick('hasGarden', d.hasGarden), hasPool: pick('hasPool', d.hasPool),
      views: pick('views', d.views),
    },
    sellingIntent: d.sellingIntent || undefined,
    language,
  };
}
