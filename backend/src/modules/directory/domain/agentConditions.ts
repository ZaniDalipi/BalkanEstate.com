/** Agent directory query → conditions on an agent. Pure; a value that does not parse is ignored. */

import { escapeRegex } from '../../../utils/escapeRegex';

type Condition = Record<string, unknown>;

const above = (raw: unknown): number | null => {
  const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
  return Number.isFinite(value) && value > 0 ? value : null;
};

const words = (raw: unknown): string[] =>
  typeof raw === 'string' ? raw.split(',').map((word) => word.trim()).filter(Boolean).slice(0, 20) : [];

const AVERAGE_SALE = { $divide: ['$totalSalesValue', '$totalSales'] };
const PRICE_RANGES = new Map<unknown, Condition>(Object.entries({
  affordable: { $lte: [AVERAGE_SALE, 150_000] },
  mid: { $and: [{ $gte: [AVERAGE_SALE, 150_000] }, { $lte: [AVERAGE_SALE, 500_000] }] },
  luxury: { $gte: [AVERAGE_SALE, 500_000] },
}));

export function agentConditions(query: Record<string, unknown>): Condition[] {
  const conditions: Condition[] = [{ isActive: true }];
  if (query.licensed === 'true') conditions.push({ licenseVerified: true });
  if (query.licensed === 'false') conditions.push({ licenseVerified: { $ne: true } });

  const specializations = words(query.specialization);
  if (specializations.length > 0) {
    conditions.push({ specializations: { $in: specializations.map((word) => new RegExp(escapeRegex(word), 'i')) } });
  }

  const rating = above(query.minRating);
  if (rating !== null) conditions.push({ rating: { $gte: rating } });
  const experience = above(query.minExperience);
  if (experience !== null) conditions.push({ yearsOfExperience: { $gte: experience } });

  const price = PRICE_RANGES.get(query.price);
  // Judged by what they sold: an agent with no sales has no price range yet.
  if (price) conditions.push({ $expr: { $cond: [{ $gt: ['$totalSales', 0] }, price, false] } });
  return conditions;
}

const NAME = ['person.name', 'agencyName'];
const PLACE = ['person.city', 'person.country', 'person.address', 'officeAddress', 'serviceAreas'];
const SPECIALIZATION = ['specializations'];
const EVERYTHING = [...NAME, ...PLACE, ...SPECIALIZATION, 'languages', 'bio'];

/** The fields a search looks at; `person` is the agent's user account. */
export function searchedFields(searchIn: unknown): string[] {
  switch (searchIn) {
    case 'name':
      return NAME;
    case 'location':
      return PLACE;
    case 'specialization':
      return SPECIALIZATION;
    default:
      return EVERYTHING;
  }
}

/** Whether a text in this search can mean a place: not when only names or specialties are asked for. */
export const searchesPlaces = (searchIn: unknown): boolean => searchIn !== 'name' && searchIn !== 'specialization';

/** Sort orders by name; anything else is the site's own score. `_id` settles ties, so pages never overlap. */
export function agentSort(sort: unknown): Record<string, 1 | -1> {
  switch (sort) {
    case 'rating':
      return { rating: -1, score: -1, _id: -1 };
    case 'experience':
      return { yearsOfExperience: -1, score: -1, _id: -1 };
    case 'sales':
      return { totalSales: -1, score: -1, _id: -1 };
    case 'licensed':
      return { licenseVerified: -1, rating: -1, score: -1, _id: -1 };
    case 'name':
      return { 'person.name': 1, _id: -1 };
    default:
      return { score: -1, rating: -1, _id: -1 };
  }
}
