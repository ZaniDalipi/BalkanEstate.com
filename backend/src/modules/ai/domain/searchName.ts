import { placeText } from './requestText';

const NUMBER_FILTERS = ['minPrice', 'maxPrice', 'beds', 'baths', 'livingRooms', 'minSqft', 'maxSqft'];
const SELLER_TYPES = ['agent', 'private'];
const MAX_NAME_LENGTH = 80;

/** The filters a name can mention, and nothing else of what was sent. */
export const nameableFilters = (raw: Record<string, unknown>): Record<string, string | number> => {
  const filters: Record<string, string | number> = {};
  const query = placeText(raw.query);
  if (query) filters.query = query;
  for (const field of NUMBER_FILTERS) {
    const value = raw[field];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) filters[field] = value;
  }
  if (SELLER_TYPES.includes(String(raw.sellerType))) filters.sellerType = String(raw.sellerType);
  return filters;
};

/** One short line, whatever the model wrote. */
export const readName = (answer: string): string => placeText(answer).slice(0, MAX_NAME_LENGTH);
