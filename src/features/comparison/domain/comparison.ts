/** Comparison rules: which value of a row is best, and which rows apply. Pure. */

export type BestDirection = 'min' | 'max';

/** The numeric rows and which end is best (cheapest price; most of everything else; newest year). */
export const BEST_DIRECTION = {
  price: 'min',
  beds: 'max',
  baths: 'max',
  livingRooms: 'max',
  sqft: 'max',
  yearBuilt: 'max',
  parking: 'max',
} as const satisfies Record<string, BestDirection>;

export type NumericRow = keyof typeof BEST_DIRECTION;

/** The best number in a row, or null when no compared home has a number there. */
export function bestValue<T>(items: T[], key: keyof T, direction: BestDirection): number | null {
  const values = items.map(item => item[key]).filter((v): v is T[keyof T] & number => typeof v === 'number');
  if (values.length === 0) return null;
  return direction === 'min' ? Math.min(...values) : Math.max(...values);
}

/**
 * Rooms and year-built are meaningless for a plot of land — skip those rows only
 * when every compared property is land, so a mixed comparison (e.g. land vs.
 * house) still shows the rows that apply to the house.
 */
export const allLand = (items: { propertyType?: string }[]): boolean => items.every(p => p.propertyType === 'land');

/** A cell is marked best when its own value is the row's best number. */
export const isBestValue = (value: unknown, best: number | null | undefined): boolean =>
  best != null && typeof value === 'number' && value === best;

/** What a cell shows: a single value, or a list (features, materials). */
export type CellValue = string | number | string[] | null | undefined;
