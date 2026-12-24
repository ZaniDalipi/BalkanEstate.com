/**
 * Server-side validation of a V2 valuation request. Pure; the controller
 * passes `req.body` straight in. Every answer may be "unknown" (null/absent),
 * and unknown stays null: it is never coerced to false or zero.
 *
 * `areaSqm` is canonical. The legacy V1 field `sqft` is accepted as an alias
 * because it has always carried square metres (it was only misnamed).
 */

import type { LocationPrecision } from './evidence';
import { isSubjectType, type SubjectType } from './methodology';
import { resolveCity, resolveCountryCode, type CountryCode } from '../../../shared/places/places';
import { CONDITIONS, type Condition, type Subject } from './subject';

export const SELLING_INTENTS = ['curious', 'considering', 'within-12-months', 'within-6-months', 'within-3-months', 'ready', 'professional-valuation'] as const;
const PRECISIONS: LocationPrecision[] = ['exact', 'street', 'neighbourhood', 'city'];
const VIEWS = ['sea', 'lake', 'mountain', 'city', 'park', 'garden', 'river', 'street'];
const ORIENTATIONS = ['north', 'south', 'east', 'west', 'north-east', 'north-west', 'south-east', 'south-west'];

export interface ParsedValuationRequest {
  subject: Subject;
  address?: string;
  cityName: string;
  sellingIntent?: (typeof SELLING_INTENTS)[number];
  language?: string;
  /** Everything the owner told us, normalised, for the record and recalculation. */
  stored: Record<string, unknown>;
}

export type ParseResult = { ok: true; value: ParsedValuationRequest } | { ok: false; field: string; error: string };

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const isNil = (v: unknown) => v === undefined || v === null || v === '';

class Invalid extends Error { constructor(public field: string, msg: string) { super(msg); } }

function num(o: Obj, key: string, min: number, max: number, integer = false): number | null {
  const v = o[key];
  if (isNil(v)) return null;
  const n = typeof v === 'string' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    throw new Invalid(key, `${key} must be ${integer ? 'a whole number' : 'a number'} between ${min} and ${max}`);
  }
  return n;
}
function tri(o: Obj, key: string): boolean | null {
  const v = o[key];
  if (isNil(v) || v === 'unknown') return null;
  if (typeof v === 'boolean') return v;
  throw new Invalid(key, `${key} must be true, false or unknown`);
}
function oneOf<T extends string>(o: Obj, key: string, allowed: readonly T[]): T | null {
  const v = o[key];
  if (isNil(v) || v === 'unknown') return null;
  if (typeof v === 'string' && (allowed as readonly string[]).includes(v)) return v as T;
  throw new Invalid(key, `${key} must be one of: ${allowed.join(', ')}`);
}
function text(o: Obj, key: string, max: number): string | undefined {
  const v = o[key];
  if (isNil(v)) return undefined;
  if (typeof v !== 'string') throw new Invalid(key, `${key} must be text`);
  const t = v.replace(/[\u0000-\u001f<>]/g, '').trim();
  if (t.length > max) throw new Invalid(key, `${key} is too long`);
  return t || undefined;
}

export function parseValuationRequest(body: unknown, now: Date): ParseResult {
  try {
    const b = obj(body);
    const loc = obj(b.location);
    const d = obj(b.details);
    const countryCode = resolveCountryCode(text(loc, 'countryCode', 60) ?? text(loc, 'country', 60)) as CountryCode | null;
    if (!countryCode) throw new Invalid('country', 'Choose one of the supported countries');
    const cityName = text(loc, 'city', 120);
    if (!cityName) throw new Invalid('city', 'City is required');
    const lat = num(loc, 'lat', -90, 90);
    const lng = num(loc, 'lng', -180, 180);
    if ((lat === null) !== (lng === null)) throw new Invalid('lat', 'Latitude and longitude go together');
    const precision = oneOf(loc, 'precision', PRECISIONS) ?? (lat === null ? 'city' : 'street');
    if (lat === null && (precision === 'exact' || precision === 'street')) throw new Invalid('precision', 'An exact location needs a map position');

    const type = b.propertyType;
    if (!isSubjectType(type)) throw new Invalid('propertyType', 'Choose a property type');
    const areaSqm = num(d, 'areaSqm', 1, 100_000) ?? num(d, 'sqft', 1, 100_000);
    const landAreaSqm = num(d, 'landAreaSqm', 1, 10_000_000);
    const isLand = type === 'residential-land' || type === 'agricultural-land';
    if (isLand && landAreaSqm === null && areaSqm === null) throw new Invalid('landAreaSqm', 'Land area is required');
    if (!isLand && areaSqm === null) throw new Invalid('areaSqm', 'Usable area is required');
    if (type === 'apartment' && areaSqm !== null && areaSqm > 2_000) throw new Invalid('areaSqm', 'That is unusually large for an apartment — check the area is in m²');

    const year = now.getUTCFullYear();
    const yearBuilt = num(d, 'yearBuilt', 1700, year + 5, true);
    const renovationYear = num(d, 'renovationYear', 1900, year, true);
    if (renovationYear !== null && yearBuilt !== null && renovationYear < yearBuilt) throw new Invalid('renovationYear', 'Renovation cannot be before construction');
    const floor = num(d, 'floor', -3, 120, true);
    const totalFloors = num(d, 'totalFloors', 1, 120, true);
    if (floor !== null && totalFloors !== null && floor > totalFloors) throw new Invalid('floor', 'Floor cannot be above the top floor');
    const viewsRaw = d.views;
    let views: string[] | null = null;
    if (Array.isArray(viewsRaw)) {
      if (!viewsRaw.every((v) => typeof v === 'string' && VIEWS.includes(v))) throw new Invalid('views', 'Unknown view type');
      views = [...new Set(viewsRaw as string[])];
    }

    const subject: Subject = {
      type: type as SubjectType,
      countryCode,
      cityId: resolveCity(cityName, countryCode)?.id ?? undefined,
      neighbourhood: text(loc, 'neighbourhood', 120),
      buildingId: text(loc, 'buildingId', 64),
      lat: lat ?? undefined,
      lng: lng ?? undefined,
      locationPrecision: precision,
      areaSqm: (isLand ? landAreaSqm ?? areaSqm : areaSqm) as number,
      landAreaSqm,
      bedrooms: num(d, 'bedrooms', 0, 50, true),
      bathrooms: num(d, 'bathrooms', 0, 50, true),
      floor,
      totalFloors,
      yearBuilt,
      renovationYear,
      condition: oneOf(d, 'condition', CONDITIONS) as Condition | null,
      hasElevator: tri(d, 'hasElevator'),
      hasParking: tri(d, 'hasParking'),
      views,
      ownListingId: text(b, 'ownListingId', 64),
    };

    const stored: Record<string, unknown> = {
      location: { countryCode, city: cityName, neighbourhood: subject.neighbourhood, municipality: text(loc, 'municipality', 120), postalCode: text(loc, 'postalCode', 20), precision },
      propertyType: type,
      details: {
        areaSqm, grossAreaSqm: num(d, 'grossAreaSqm', 1, 100_000), landAreaSqm,
        bedrooms: subject.bedrooms, bathrooms: subject.bathrooms, livingRooms: num(d, 'livingRooms', 0, 20, true),
        floor, totalFloors, yearBuilt, renovationYear,
        constructionQuality: oneOf(d, 'constructionQuality', ['basic', 'standard', 'high', 'luxury']),
        condition: subject.condition,
        interiorCondition: oneOf(d, 'interiorCondition', CONDITIONS),
        furnishing: oneOf(d, 'furnishing', ['furnished', 'semi-furnished', 'unfurnished']),
        heating: oneOf(d, 'heating', ['central', 'district', 'gas', 'electric', 'heat-pump', 'wood', 'none']),
        cooling: tri(d, 'cooling'),
        energyRating: oneOf(d, 'energyRating', ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G']),
        hasElevator: subject.hasElevator, hasParking: subject.hasParking, hasGarage: tri(d, 'hasGarage'),
        hasBalcony: tri(d, 'hasBalcony'), terraceSqm: num(d, 'terraceSqm', 0, 5_000),
        hasGarden: tri(d, 'hasGarden'), hasPool: tri(d, 'hasPool'), hasStorage: tri(d, 'hasStorage'),
        accessible: tri(d, 'accessible'), orientation: oneOf(d, 'orientation', ORIENTATIONS), views,
        newDevelopment: tri(d, 'newDevelopment'),
        completionStatus: oneOf(d, 'completionStatus', ['completed', 'under-construction', 'off-plan']),
        zoning: oneOf(d, 'zoning', ['residential', 'mixed', 'agricultural', 'commercial', 'unknown-zoning']),
        roadAccess: tri(d, 'roadAccess'), utilities: tri(d, 'utilities'),
        slope: oneOf(d, 'slope', ['flat', 'gentle', 'steep']),
      },
    };

    return {
      ok: true,
      value: {
        subject,
        address: text(loc, 'address', 300),
        cityName,
        sellingIntent: oneOf(b, 'sellingIntent', SELLING_INTENTS) ?? undefined,
        language: text(b, 'language', 5),
        stored,
      },
    };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, field: e.field, error: e.message };
    throw e;
  }
}
