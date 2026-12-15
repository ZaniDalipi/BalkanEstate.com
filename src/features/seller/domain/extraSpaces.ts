import { typeHasAttribute, type TypeAttribute } from '@/src/shared/property/typeAttributes';

/**
 * Spaces that come with a listing besides its rooms — balconies, terraces, a
 * basement — each asked as "does it have one?", then how many and how big.
 *
 * The form keeps these values under the API's own names, so the same object
 * goes from the form to the payload to the database without renaming.
 */

/** Fields of this group the form holds, named as the API names them. */
export const EXTRA_SPACE_FIELDS = [
  'hallways',
  'balconies',
  'balconyArea',
  'terraces',
  'terraceArea',
  'basementRooms',
  'basementArea',
  'parkingArea',
] as const satisfies readonly TypeAttribute[];

export type ExtraSpaceField = (typeof EXTRA_SPACE_FIELDS)[number];
export type ExtraSpaceValues = Record<ExtraSpaceField, number>;

export interface ExtraSpace {
  id: 'balcony' | 'terrace' | 'basement';
  /** The count attribute; its presence on a type decides whether it is asked. */
  count: ExtraSpaceField;
  /** The combined area of all of them, in m². */
  area: ExtraSpaceField;
  /** Most a seller may enter; more is a typo, not a home. */
  maxCount: number;
}

export const EXTRA_SPACES: readonly ExtraSpace[] = [
  { id: 'balcony', count: 'balconies', area: 'balconyArea', maxCount: 20 },
  { id: 'terrace', count: 'terraces', area: 'terraceArea', maxCount: 10 },
  { id: 'basement', count: 'basementRooms', area: 'basementArea', maxCount: 20 },
];

export const EMPTY_EXTRA_SPACES: ExtraSpaceValues = Object.fromEntries(
  EXTRA_SPACE_FIELDS.map((field) => [field, 0]),
) as ExtraSpaceValues;

/** A usable count or area: finite and not negative. Anything else is "none". */
const toAmount = (value: unknown): number => {
  const amount = typeof value === 'string' ? Number(value.trim()) : value;
  return typeof amount === 'number' && Number.isFinite(amount) && amount > 0 ? amount : 0;
};

/**
 * The group's values read from a saved listing or from form state.
 * Missing or unusable values read as 0, which the form shows as "none".
 */
export const extraSpacesFrom = (source: object | null | undefined): ExtraSpaceValues => {
  const record = (source ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    EXTRA_SPACE_FIELDS.map((field) => [field, toAmount(record[field])]),
  ) as ExtraSpaceValues;
};

/** The spaces a listing of this type is asked about, in form order. */
export const spacesForType = (propertyType: unknown): readonly ExtraSpace[] =>
  EXTRA_SPACES.filter((space) => typeHasAttribute(propertyType, space.count));

/**
 * The count after the seller answers "does it have one?".
 *
 * Turning it on keeps a count already entered (switching back and forth must
 * not lose "3") and otherwise starts at one. Turning it off stores zero.
 */
export const countAfterToggle = (on: boolean, current: unknown, maxCount: number): number => {
  if (!on) return 0;
  const count = toAmount(current);
  return count > 0 ? Math.min(Math.trunc(count), maxCount) || 1 : 1;
};

/**
 * Count and area after the toggle. Turning a space off clears its area too:
 * "no basement, 12 m² of basement" would be printed as a fact.
 */
export const toggleSpace = (
  on: boolean,
  count: unknown,
  area: unknown,
  maxCount: number,
): { count: number; area: number } => ({
  count: countAfterToggle(on, count, maxCount),
  area: on ? toAmount(area) : 0,
});

/** The group's values exactly as held, for validation to judge as entered. */
export const pickExtraSpaces = (values: ExtraSpaceValues): ExtraSpaceValues =>
  Object.fromEntries(EXTRA_SPACE_FIELDS.map((field) => [field, values[field]])) as ExtraSpaceValues;

/**
 * The listing's yes/no balcony flag, which the search filters on. A count of
 * balconies answers it: a listing with two balconies is not "no balcony",
 * whatever the features checklist was left at.
 */
export const balconyFlag = (explicit: boolean | undefined, values: Pick<ExtraSpaceValues, 'balconies'>): boolean =>
  toAmount(values.balconies) > 0 || explicit === true;
