import { searchConditions, searchSort } from './searchConditions';

type Condition = Record<string, unknown>;
type Query = Record<string, unknown>;

const SEARCHED = ['title', 'city', 'country', 'address', 'propertyType', 'propertyId'];
const MAX_WORDS = 8;

/** Orders an agency's page offers besides newest first. */
export const AGENCY_LISTING_SORTS = ['price_asc', 'price_desc', 'area_desc'];

/**
 * What a visitor narrows an agency's listings down to, status and kind aside.
 * Every word typed has to be found, each in any field: "villa durres" is villas
 * in Durrës. The description is left out: almost any word is in it somewhere.
 */
export function agencyListingConditions(asked: Query, patternOf: (word: string) => RegExp | null): Condition[] {
  const words = String(asked.query ?? '').split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);
  return [
    ...words.map(patternOf).filter((pattern) => pattern !== null)
      .map((pattern) => ({ $or: SEARCHED.map((field) => ({ [field]: pattern })) })),
    ...(asked.propertyType ? [{ propertyType: asked.propertyType }] : []),
    ...searchConditions({ minPrice: asked.minPrice, maxPrice: asked.maxPrice, beds: asked.beds }),
  ];
}

/**
 * `_id` settles the order of listings imported at the same moment or priced the
 * same, so that none is shown on two pages or on neither.
 */
export const agencyListingSort = (sortBy: unknown): Record<string, 1 | -1> =>
  AGENCY_LISTING_SORTS.includes(String(sortBy)) ? { ...searchSort(sortBy), _id: -1 } : { createdAt: -1, _id: -1 };
