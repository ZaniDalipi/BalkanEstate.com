import type { PriceFigures, PriceTable } from '@/src/features/market-pages';
import { normalizePlaceName } from '@/src/shared/geo';
import type { ExplorerDeal } from './explorerTypes';

export interface CityPrice {
  /** Median asking price (sale) or monthly rent (rent), in euros. */
  median: number;
  /** Median per m², when enough listings give their size. */
  perSqm: number | null;
  /** How many priced listings the median is taken over. */
  sample: number;
}

const toPrice = (f: PriceFigures): CityPrice | null =>
  f.priceMedian === null ? null : { median: f.priceMedian, perSqm: f.pricePerSqmMedian, sample: f.pricedCount };

/**
 * The price table's figures for one city and deal, or null when the table has
 * no median for it (too few priced listings, or the city is not listed). The
 * city is matched by name, ignoring case and diacritics, within its country.
 */
export function findCityPrice(table: PriceTable, countryCode: string, city: string, deal: ExplorerDeal): CityPrice | null {
  const country = table.countries.find((c) => c.code === countryCode);
  const wanted = normalizePlaceName(city);
  const row = country?.cities.find((c) => normalizePlaceName(c.name) === wanted);
  return row ? toPrice(row[deal]) : null;
}
