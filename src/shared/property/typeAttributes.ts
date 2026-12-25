import { PROPERTY_TYPES, type PropertyType } from '@/shared/types/property.types';
import { PARKING_TYPES, type ParkingType } from '@/backend/src/contracts/property';

/**
 * What each kind of listing is actually described by.
 *
 * A parking space has no bedrooms and a plot of land has no bathrooms, yet
 * every listing carried the same fields, so a parking space was advertised as
 * "0 Beds · 0 Baths" and its form asked how many living rooms it had. The
 * fix is not another `propertyType === 'land'` check next to the last one —
 * those had already spread across the form, the cards and the markers, each
 * one free to disagree. It is this table: one statement per type of what it
 * has, read by everything.
 *
 * Three things come out of it:
 *
 *   - **The form** asks only for attributes the type has.
 *   - **The search** shows only those, under the type's own name and colour.
 *   - **The write path** drops the rest, on both sides of the API, so the
 *     database never stores a bedroom count for a garage. That is what makes
 *     this the single source of truth rather than a display convention:
 *     nothing downstream has to remember which fields to ignore.
 *
 * Adding a type means adding a row here; nothing else has to be found and
 * updated, and a missing row is a type error rather than a screen that
 * quietly asks for the wrong things.
 */

/**
 * Attributes that only some types carry.
 *
 * These are the names used on `Property` — the API and the database speak the
 * same words — so the write path can filter a payload by this list directly.
 * Area, price, address and the rest belong to every listing and are not here.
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

/**
 * Attributes that measure an area rather than count things.
 *
 * A count has to be whole — there is no half an office — but an area does not:
 * a plot really can be 101.5 m². They are also not bounded by
 * `MAX_ATTRIBUTE_COUNT`: a villa's land can run to thousands of square metres,
 * where a room count that large is a typo.
 *
 * Mirrored by `MEASURED_ATTRIBUTES` in `validation.ts` and in the backend's own
 * copy of this table.
 */
export const MEASURED_ATTRIBUTES: ReadonlySet<TypeAttribute> = new Set([
  'openPlanArea',
  'landArea',
  'buildingArea',
  'grossArea',
  'netArea',
]);

/**
 * The size of a space that comes *with* the listing rather than being part of
 * its floor: a balcony, a terrace, a basement, the parking spots.
 *
 * Measured like the areas above (fractional, bounded by the area limit) but
 * kept out of `MEASURED_ATTRIBUTES` on purpose: that set is what a listing's
 * total area is resolved from, and a 90 m² basement or a 40 m² terrace is not
 * the size of the flat. Mirrored in the backend's copy of this table.
 */
export const SPACE_AREA_ATTRIBUTES: ReadonlySet<TypeAttribute> = new Set([
  'balconyArea',
  'terraceArea',
  'basementArea',
  'parkingArea',
]);

/** True for any attribute that is an area in m² rather than a count. */
export const isAreaAttribute = (attribute: TypeAttribute): boolean =>
  MEASURED_ATTRIBUTES.has(attribute) || SPACE_AREA_ATTRIBUTES.has(attribute);

/** How a parking space is arranged (the API contract's list). */
export { PARKING_TYPES };
export type { ParkingType };

export const isParkingType = (value: unknown): value is ParkingType =>
  typeof value === 'string' && (PARKING_TYPES as readonly string[]).includes(value);

/** A stat chip on a search card, in the order it is shown. */
export type StatKey = 'beds' | 'baths' | 'livingRooms' | 'sqft' | 'parking' | 'parkingType' | 'offices' | 'openPlanArea';

interface TypeProfile {
  /** Attributes this type may carry. Everything else is dropped on write. */
  attributes: readonly TypeAttribute[];
  /**
   * What a search card leads with. Area is on every type — it is the one
   * measure every listing has — and the rest is what tells this type apart.
   */
  stats: readonly StatKey[];
  /**
   * Marker and badge colour. Lives here rather than in the map so a card, a
   * badge and a pin cannot show one listing in three colours.
   */
  color: string;
}

/**
 * What comes with a home besides its rooms: balconies, terraces, a basement
 * and parking spots, each counted and measured — "2 balconies (8 m²), a
 * 12 m² cellar, one 14 m² garage spot" is how these are sold. A zero means it
 * has none and is never printed (see `attributeEntries`).
 */
const HOME_EXTRA_SPACES = [
  'balconies', 'balconyArea', 'terraces', 'terraceArea',
  'basementRooms', 'basementArea', 'parking', 'parkingArea',
] as const satisfies readonly TypeAttribute[];

const RESIDENTIAL_ATTRIBUTES = [
  'beds', 'baths', 'livingRooms', 'kitchens', 'diningRooms',
  'toilets', 'storageRooms', 'offices', 'hallways', 'totalFloors',
  ...HOME_EXTRA_SPACES,
] as const satisfies readonly TypeAttribute[];

const RESIDENTIAL_STATS = ['beds', 'baths', 'livingRooms', 'sqft'] as const satisfies readonly StatKey[];

/**
 * A building on its own plot is sold as two measurements, not one: how much
 * ground it stands on and how much of that is built. Listed before the room
 * counts because that pair is what two of them are compared by.
 *
 * A house belongs here as much as a villa does. Asking a house for one plain
 * "Area" left the seller to decide whether that meant the plot or the floor
 * they walk on, and the buyer to guess which they had been told — the same
 * question, asked ambiguously, that gross and net answer for a flat.
 */
const PLOTTED_HOME_ATTRIBUTES = [
  'landArea', 'buildingArea', ...RESIDENTIAL_ATTRIBUTES,
] as const satisfies readonly TypeAttribute[];

const PROFILES: Record<PropertyType, TypeProfile> = {
  house: { attributes: PLOTTED_HOME_ATTRIBUTES, stats: RESIDENTIAL_STATS, color: '#0252CD' },
  // A flat is measured gross (its share of the walls and common parts included)
  // and net (the floor actually walked on). Buyers are quoted both and the two
  // differ by 10-25%, so carrying only one of them misstates the flat.
  apartment: {
    attributes: ['grossArea', 'netArea', ...RESIDENTIAL_ATTRIBUTES, 'floorNumber'],
    stats: RESIDENTIAL_STATS,
    color: '#28a745',
  },
  villa: { attributes: PLOTTED_HOME_ATTRIBUTES, stats: RESIDENTIAL_STATS, color: '#6f42c1' },
  'luxury-villa': {
    attributes: PLOTTED_HOME_ATTRIBUTES,
    stats: RESIDENTIAL_STATS,
    color: '#FFA500', // Amber/gold — exclusive to the Luxury Villas tab
  },
  // Business premises are described by working space, not by rooms to sleep
  // in: how many offices, how much of it is open plan, whether there is a
  // kitchen, and how many WCs.
  commercial: {
    // Premises have no balconies to sell, but a terrace (a café's), a
    // basement (a shop's stockroom) and parking all add to what they are worth.
    attributes: [
      'offices', 'openPlanArea', 'kitchens', 'toilets', 'storageRooms', 'floorNumber', 'totalFloors',
      'terraces', 'terraceArea', 'basementRooms', 'basementArea', 'parking', 'parkingArea',
    ],
    stats: ['sqft', 'offices', 'openPlanArea'],
    color: '#E11D48', // Rose — business premises
  },
  // A parking space is an area, a number of spaces and how it is arranged.
  // Its condition comes from the same enum every other type uses.
  parking: {
    attributes: ['parking', 'parkingType', 'floorNumber'],
    // How the space is arranged is the thing that tells two garages apart, so
    // it earns a place on the card rather than only on the detail page.
    stats: ['sqft', 'parking', 'parkingType'],
    color: '#475569', // Slate — reads like parking signage
  },
  land: { attributes: [], stats: ['sqft'], color: '#8B4513' },
  // 'other' is the escape hatch for a listing that fits nothing above, so it
  // keeps every attribute rather than guessing which ones do not apply.
  other: {
    attributes: TYPE_ATTRIBUTES,
    stats: RESIDENTIAL_STATS,
    color: '#0D9488', // Teal — distinct from every other type
  },
};

/** Anything unrecognised is treated as 'other', which hides nothing. */
const profileFor = (type: unknown): TypeProfile =>
  PROFILES[type as PropertyType] ?? PROFILES.other;

/** True when a listing of this type is described by `attribute`. */
export const typeHasAttribute = (type: unknown, attribute: TypeAttribute): boolean =>
  profileFor(type).attributes.includes(attribute);

/** Every attribute this type carries, in declaration order. */
export const attributesForType = (type: unknown): readonly TypeAttribute[] =>
  profileFor(type).attributes;

/** The stat chips a search card shows for this type, in order. */
export const statsForType = (type: unknown): readonly StatKey[] => profileFor(type).stats;

/** The colour this type is drawn in, everywhere it is drawn. */
export const colorForType = (type: unknown): string => profileFor(type).color;

/**
 * Drop attributes a type does not have.
 *
 * The write path's half of the contract: a payload that names bedrooms on a
 * parking space loses them here rather than being rejected, because a client
 * sending a field the type ignores is sloppy, not hostile, and failing the
 * whole listing over it would be worse than silently filing it correctly.
 * Values that are genuinely wrong — a negative count, a bad parking type —
 * are a different matter and are rejected by `validateTypeAttributes`.
 */
export const stripAttributesForType = <T extends Record<string, unknown>>(
  type: unknown,
  input: T,
): Partial<T> => {
  const kept = new Set<string>(profileFor(type).attributes);
  const result: Partial<T> = {};

  for (const [key, value] of Object.entries(input)) {
    // Only the type-dependent names are filtered; everything else — price,
    // area, address — belongs to every listing and passes through.
    if (!(TYPE_ATTRIBUTES as readonly string[]).includes(key) || kept.has(key)) {
      result[key as keyof T] = value as T[keyof T];
    }
  }

  return result;
};

/**
 * Carry the type-dependent attributes across a transform boundary.
 *
 * The API and the database use the same names as `Property`, so a transform
 * has nothing to translate here — it only has to not forget anything. Naming
 * each attribute by hand is what went wrong before: `openPlanArea` and
 * `parkingType` were added to the type table and to the form, and then
 * silently dropped by every transform and by the server's write allow-list,
 * so a shop's office count and open-plan area were collected from the seller
 * and thrown away on the way to the database. Reading the table itself means
 * the next attribute cannot go missing the same way.
 *
 * Absent keys stay absent — a type that does not carry an attribute must not
 * gain an explicit `undefined`, which would read as "clear this field".
 */
export const copyTypeAttributes = (source: Record<string, unknown> | null | undefined) => {
  const copied: Record<string, unknown> = {};
  if (!source) return copied;

  for (const attribute of TYPE_ATTRIBUTES) {
    if (source[attribute] !== undefined) copied[attribute] = source[attribute];
  }
  // The named balconies, terraces, basements and spots travel with the counts.
  if (Array.isArray(source.spaceItems)) copied.spaceItems = source.spaceItems;

  return copied;
};

/**
 * A zero that means something.
 *
 * "0 dining rooms" is the absence of a field worth printing, so a zero count
 * is skipped. A ground floor is genuinely floor 0, though, and hiding it would
 * lose the one thing the seller said about where the flat is.
 */
const MEANINGFUL_ZEROES = new Set<TypeAttribute>(['floorNumber']);

export interface AttributeEntry {
  attribute: TypeAttribute;
  value: number | string;
}

/**
 * What to show about a listing, in table order.
 *
 * The read side's half of the same contract the write path enforces: a type
 * carries the attributes its profile names and no others, so a garage is never
 * described as having zero bedrooms and a shop is never asked to explain its
 * living rooms. Pages that hard-coded "beds, baths, living rooms unless it is
 * land" printed exactly those zeroes; reading the table instead means a page
 * shows what the seller was actually asked for.
 *
 * Attributes with nothing to say are left out — an absent value, and a zero
 * count, which is the absence of a room rather than a fact about one.
 */
export const attributeEntries = (
  property: Record<string, unknown> | null | undefined,
  attributes: readonly TypeAttribute[] = attributesForType(property?.propertyType),
): AttributeEntry[] => {
  if (!property) return [];

  const entries: AttributeEntry[] = [];
  for (const attribute of attributes) {
    const value = property[attribute];
    if (value === undefined || value === null || value === '') continue;
    if (value === 0 && !MEANINGFUL_ZEROES.has(attribute)) continue;
    if (typeof value !== 'number' && typeof value !== 'string') continue;

    entries.push({ attribute, value });
  }

  return entries;
};

/** Type-checked list of every type, for exhaustive tests and pickers. */
export const ALL_PROPERTY_TYPES: readonly PropertyType[] = PROPERTY_TYPES;
