import { parseNumber, type NumberRule } from '../../../shared/validation';

/**
 * What the numbers of a listing may be. Basements, studios (no bedroom) and
 * half rooms are normal here; endless, negative or absurd values are not.
 */

const area: NumberRule = { min: 0, max: 10_000_000 };
const rooms: NumberRule = { min: 0, max: 1_000, maxDecimals: 1 };
const kilometres: NumberRule = { min: 0, max: 5_000 };
const months: NumberRule = { min: 1, max: 1_200, integer: true };
export const PRICE: NumberRule = { min: 0, max: 100_000_000_000 };

const RULES: Record<string, NumberRule> = {
  price: PRICE, securityDeposit: PRICE,
  sqft: area, openPlanArea: area, landArea: area, buildingArea: area, grossArea: area, netArea: area,
  balconyArea: area, terraceArea: area, basementArea: area, parkingArea: area,
  beds: rooms, baths: rooms, livingRooms: rooms, kitchens: rooms, diningRooms: rooms, toilets: rooms, storageRooms: rooms, offices: rooms,
  hallways: rooms, balconies: rooms, terraces: rooms, basementRooms: rooms, parking: { min: 0, max: 100_000, integer: true },
  floorNumber: { min: -20, max: 300, integer: true }, totalFloors: { min: 0, max: 300, integer: true },
  yearBuilt: { min: 0, max: 2_200, integer: true }, expectedCompletionYear: { min: 1_900, max: 2_200, integer: true },
  lat: { min: -90, max: 90 }, lng: { min: -180, max: 180 },
  distanceToCenter: kilometres, distanceToSea: kilometres, distanceToSchool: kilometres, distanceToHospital: kilometres,
  minimumLeaseDuration: months, maximumLeaseDuration: months,
};

export interface NumberProblem { field: string; message: string }
type Values = Record<string, unknown>;

/** A form sends an empty field as '' or null; that is "not given", and required fields are checked by the model. */
const isGiven = (value: unknown): boolean => value !== undefined && value !== null && value !== '';

/** Two numbers that contradict each other: [smaller, larger, what is wrong]. 0 and nothing mean "not known". */
const PAIRS: [string, string, string][] = [
  ['floorNumber', 'totalFloors', 'cannot be above the number of floors'],
  ['netArea', 'grossArea', 'cannot be larger than the gross area'],
  ['minimumLeaseDuration', 'maximumLeaseDuration', 'cannot be longer than the maximum'],
];

/** Problems with the numbers in `input`; `stored` gives the other half of a pair when only one is changed. */
export const listingNumberProblems = (input: Values, stored: Values = {}): NumberProblem[] => {
  const problems: NumberProblem[] = [];
  for (const [field, rule] of Object.entries(RULES)) {
    if (!isGiven(input[field])) continue;
    const parsed = parseNumber(input[field], rule);
    if (parsed.ok === false) problems.push({ field, message: `${field} ${parsed.reason}` });
  }
  if (problems.length > 0) return problems;
  for (const [small, large, reason] of PAIRS) {
    if (!isGiven(input[small]) && !isGiven(input[large])) continue;
    const [low, high] = [small, large].map((field) => Number(isGiven(input[field]) ? input[field] : stored[field] ?? 0));
    if (low > 0 && high > 0 && low > high) problems.push({ field: small, message: `${small} ${reason}` });
  }
  const intervals = input.priceIntervals;
  if (Array.isArray(intervals)) {
    if (intervals.length > 100) problems.push({ field: 'priceIntervals', message: 'priceIntervals has too many entries' });
    else if (intervals.some((one) => parseNumber((one as Values | null)?.price, PRICE).ok === false)) problems.push({ field: 'priceIntervals', message: 'priceIntervals has a price that is not valid' });
  }
  return problems;
};
