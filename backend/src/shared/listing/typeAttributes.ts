import { PARKING_TYPES, type ParkingType } from '../../contracts/property';
import { PROPERTY_TYPES, type PropertyType } from './propertyTypes';

/**
 * What each kind of listing is described by — server-side rules.
 *
 * A mirror of `src/shared/property/typeAttributes.ts` rather than a shared
 * import, for the same reason the construction rules are mirrored: the
 * backend compiles from its own rootDir. The two copies guard different ends
 * of the same contract — the client's decides what a *form* shows and
 * submits, this one is the last word on what is *stored*, and so also covers
 * the importer and any other API client.
 *
 * The rule both copies state: a listing carries only the attributes its type
 * has. A parking space has no bedrooms, and after this runs it has no
 * bedrooms in the database either — not a zero, not a stale value from
 * before the seller changed the type, but no field at all.
 */

export const TYPE_ATTRIBUTES = [
  'beds',
  'baths',
  'livingRooms',
  'kitchens',
  'diningRooms',
  'toilets',
  'storageRooms',
  'offices',
  'openPlanArea',
  'landArea',
  'buildingArea',
  'grossArea',
  'netArea',
  'parking',
  'parkingType',
  'floorNumber',
  'totalFloors',
  'hallways',
  'balconies',
  'balconyArea',
  'terraces',
  'terraceArea',
  'basementRooms',
  'basementArea',
  'parkingArea',
] as const;

export type TypeAttribute = (typeof TYPE_ATTRIBUTES)[number];

// The parking kinds are the API contract's, shared with the web app.
export { PARKING_TYPES };
export type { ParkingType };

export const isParkingType = (value: unknown): value is ParkingType =>
  typeof value === 'string' && (PARKING_TYPES as readonly string[]).includes(value);

/** Nothing here is a count of rooms or spaces beyond this. */
export const MAX_ATTRIBUTE_COUNT = 999;

/**
 * The largest area a listing may claim, in m² — 100 hectares.
 *
 * Areas need their own ceiling: a villa's land runs to thousands of square
 * metres and a shop's open-plan floor to hundreds, so `MAX_ATTRIBUTE_COUNT`
 * would reject honest measurements. It is still bounded, because a plot the
 * size of a city is a mistyped digit rather than a listing.
 */
export const MAX_ATTRIBUTE_AREA = 1_000_000;

/**
 * Attributes that measure an area rather than count things.
 *
 * A count has to be whole — there is no half an office — but an area does
 * not: an open-plan floor really can be 102.5 m². Holding both to the same
 * "whole number" rule rejected an honest measurement, and mirrors the
 * client's `MEASURED_ATTRIBUTES`.
 */
export const MEASURED_ATTRIBUTES = new Set<string>([
  'openPlanArea', 'landArea', 'buildingArea', 'grossArea', 'netArea',
]);

/**
 * The size of a space that comes with the listing — balcony, terrace,
 * basement, parking. Fractional and bounded like an area, but not in
 * `MEASURED_ATTRIBUTES`: that set is what `sqft` is resolved from, and a
 * basement is not the size of the flat.
 */
export const SPACE_AREA_ATTRIBUTES = new Set<string>([
  'balconyArea', 'terraceArea', 'basementArea', 'parkingArea',
]);

const isAreaAttribute = (key: string): boolean =>
  MEASURED_ATTRIBUTES.has(key) || SPACE_AREA_ATTRIBUTES.has(key);

/** What comes with a home besides its rooms, each counted and measured. */
const HOME_EXTRA_SPACES: readonly TypeAttribute[] = [
  'balconies', 'balconyArea', 'terraces', 'terraceArea',
  'basementRooms', 'basementArea', 'parking', 'parkingArea',
];

const RESIDENTIAL_ATTRIBUTES: readonly TypeAttribute[] = [
  'beds', 'baths', 'livingRooms', 'kitchens', 'diningRooms',
  'toilets', 'storageRooms', 'offices', 'hallways', 'totalFloors',
  ...HOME_EXTRA_SPACES,
];

/**
 * Ground stood on and ground built over — how two buildings on their own plot
 * are compared. A house is described this way as much as a villa is; one
 * plain "Area" never said which of the two it meant.
 */
const PLOTTED_HOME_ATTRIBUTES: readonly TypeAttribute[] = [
  'landArea', 'buildingArea', ...RESIDENTIAL_ATTRIBUTES,
];

const ATTRIBUTES_BY_TYPE: Record<PropertyType, readonly TypeAttribute[]> = {
  house: PLOTTED_HOME_ATTRIBUTES,
  // Gross includes the flat's share of walls and common parts, net is the
  // floor actually walked on; a buyer is quoted both.
  apartment: ['grossArea', 'netArea', ...RESIDENTIAL_ATTRIBUTES, 'floorNumber'],
  villa: PLOTTED_HOME_ATTRIBUTES,
  'luxury-villa': PLOTTED_HOME_ATTRIBUTES,
  commercial: [
    'offices', 'openPlanArea', 'kitchens', 'toilets', 'storageRooms', 'floorNumber', 'totalFloors',
    'terraces', 'terraceArea', 'basementRooms', 'basementArea', 'parking', 'parkingArea',
  ],
  parking: ['parking', 'parkingType', 'floorNumber'],
  land: [],
  // The escape hatch keeps everything: we do not know what it is, so we do
  // not get to decide which of its fields are meaningless.
  other: TYPE_ATTRIBUTES,
};

/** Anything unrecognised is treated as 'other', which hides nothing. */
export const attributesForType = (type: unknown): readonly TypeAttribute[] =>
  ATTRIBUTES_BY_TYPE[type as PropertyType] ?? ATTRIBUTES_BY_TYPE.other;

/**
 * The attributes a listing of this type must not carry. A write that does not
 * go through the model (an import's `$set`) unsets these, so a listing whose
 * type changed stops advertising the old type's rooms.
 */
export const attributesNotOfType = (type: unknown): readonly TypeAttribute[] => {
  const kept = new Set<string>(attributesForType(type));
  return TYPE_ATTRIBUTES.filter((attribute) => !kept.has(attribute));
};

/**
 * A `$set` update kept to the listing's type, for writes that do not go
 * through the model's save hooks (imports, accepted import reviews). The
 * attributes the type does not have are dropped from the `$set` and unset,
 * so a listing whose type changed stops advertising the old type's rooms.
 */
export const typeSafeUpdate = (
  type: unknown,
  set: Record<string, unknown>,
): { $set: Record<string, unknown>; $unset?: Record<string, ''> } => {
  const stale = attributesNotOfType(type);
  const kept = { ...set };
  for (const attribute of stale) delete kept[attribute];
  return stale.length
    ? { $set: kept, $unset: Object.fromEntries(stale.map((attribute) => [attribute, ''])) }
    : { $set: kept };
};

export interface AttributeNormalization {
  ok: boolean;
  /** The attributes to store, with everything the type does not have removed. */
  fields: Record<string, unknown>;
  /** Names that were dropped — logged, never shown to the client as an error. */
  dropped: string[];
  error?: string;
}

/**
 * Filter and check a payload's type-dependent attributes.
 *
 * Dropping and rejecting are deliberately different outcomes. An attribute
 * the type does not have is dropped and reported in `dropped`, because a
 * client sending a field this type ignores is sloppy, not hostile, and
 * failing the write would lose a legitimate listing over a stray key. A value
 * that is not a count — negative, fractional, or absurd — is rejected,
 * because storing it would publish "-3 offices".
 */
export function normalizeTypeAttributes(
  propertyType: unknown,
  input: Record<string, unknown>,
): AttributeNormalization {
  const allowed = new Set<string>(attributesForType(propertyType));
  const fields: Record<string, unknown> = {};
  const dropped: string[] = [];

  for (const [key, value] of Object.entries(input)) {
    if (!(TYPE_ATTRIBUTES as readonly string[]).includes(key)) continue;

    if (!allowed.has(key)) {
      // Only report a value actually being discarded; an explicit zero or a
      // missing key is the client agreeing with us, not a mistake worth
      // logging on every write.
      if (value !== undefined && value !== null && value !== '' && value !== 0) dropped.push(key);
      continue;
    }

    if (value === undefined || value === null || value === '') continue;

    if (key === 'parkingType') {
      if (!isParkingType(value)) {
        return { ok: false, fields: {}, dropped, error: `parkingType must be one of: ${PARKING_TYPES.join(', ')}` };
      }
      fields[key] = value;
      continue;
    }

    const measured = typeof value === 'string' ? Number(value.trim()) : value;
    const mustBeWhole = !isAreaAttribute(key);
    const max = mustBeWhole ? MAX_ATTRIBUTE_COUNT : MAX_ATTRIBUTE_AREA;
    if (
      typeof measured !== 'number'
      || !Number.isFinite(measured)
      || (mustBeWhole && !Number.isInteger(measured))
      || measured < 0
      || measured > max
    ) {
      return {
        ok: false,
        fields: {},
        dropped,
        error: mustBeWhole
          ? `${key} must be a whole number between 0 and ${max}`
          : `${key} must be a number between 0 and ${max}`,
      };
    }
    fields[key] = measured;
  }

  return { ok: true, fields, dropped };
}

/** Every type, for exhaustive tests. */
export const ALL_PROPERTY_TYPES: readonly PropertyType[] = PROPERTY_TYPES;
