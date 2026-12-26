import type { MapArea } from './mapGrid';

/** One status and one kind (sale or rent) of an agency's listings, as the database adds them up. */
export interface FigureRow {
  _id: { status: string; isRent: boolean };
  count: number;
  /** Closed in the last twelve months. */
  recent: number;
  /** Of the listings that state a price. */
  priced: number;
  priceSum: number;
  minPrice: number | null;
  maxPrice: number | null;
  south: number | null;
  west: number | null;
  north: number | null;
  east: number | null;
  types: string[];
}

/** Listings of one status and kind. */
export type CountRow = Pick<FigureRow, '_id' | 'count'>;

export interface KindCounts {
  sale: number;
  rent: number;
}

export interface ListingCounts {
  active: KindCounts;
  sold: KindCounts;
  rented: KindCounts;
}

export interface AgencyListingFigures {
  counts: ListingCounts;
  /** The property types the agency has, to choose from. */
  types: string[];
  salesStats: { salesLast12Months: number; totalSales: number; minPrice: number; maxPrice: number; averagePrice: number };
  /** The smallest box holding every listing with a place on the map; null when none has. */
  area: MapArea | null;
}

const present = (values: (number | null)[]): number[] => values.filter((value): value is number => value !== null);
const sumOf = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

function areaOf(rows: readonly FigureRow[]): MapArea | null {
  const placed = present(rows.map(({ south }) => south));
  if (placed.length === 0) return null;
  return {
    south: Math.min(...placed),
    west: Math.min(...present(rows.map(({ west }) => west))),
    north: Math.max(...present(rows.map(({ north }) => north))),
    east: Math.max(...present(rows.map(({ east }) => east))),
  };
}

export function listingCounts(rows: readonly CountRow[]): ListingCounts {
  const count = (status: string, isRent: boolean) =>
    sumOf(rows.filter(({ _id }) => _id.status === status && _id.isRent === isRent).map((row) => row.count));
  const kinds = (status: string): KindCounts => ({ sale: count(status, false), rent: count(status, true) });
  return { active: kinds('active'), sold: kinds('sold'), rented: kinds('rented') };
}

/** What an agency's page says about all its listings, without loading any of them. */
export function agencyFigures(rows: readonly FigureRow[]): AgencyListingFigures {
  const sold = rows.filter(({ _id }) => _id.status === 'sold');
  const lowest = present(sold.map(({ minPrice }) => minPrice));
  const highest = present(sold.map(({ maxPrice }) => maxPrice));
  const priced = sumOf(sold.map((row) => row.priced));

  return {
    counts: listingCounts(rows),
    types: [...new Set(rows.flatMap(({ types }) => types))].sort(),
    salesStats: {
      salesLast12Months: sumOf(sold.map(({ recent }) => recent)),
      totalSales: sumOf(sold.map((row) => row.count)),
      minPrice: lowest.length > 0 ? Math.min(...lowest) : 0,
      maxPrice: highest.length > 0 ? Math.max(...highest) : 0,
      averagePrice: priced > 0 ? sumOf(sold.map(({ priceSum }) => priceSum)) / priced : 0,
    },
    area: areaOf(rows),
  };
}
