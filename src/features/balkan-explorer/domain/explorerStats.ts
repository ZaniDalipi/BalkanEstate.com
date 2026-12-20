import type { MarketHub, MarketCountrySummary } from '@/src/features/market-pages';
import type { CityCount, CountryStats } from './explorerTypes';

const MAX_CITIES = 5;

const cityCounts = (...lists: MarketCountrySummary['cities'][]): CityCount[] => {
  const merged = new Map<string, CityCount>();
  for (const list of lists) {
    for (const city of list) {
      if (city.count <= 0) continue;
      const known = merged.get(city.slug);
      if (known) known.count += city.count;
      else merged.set(city.slug, { slug: city.slug, name: city.name, count: city.count });
    }
  }
  return [...merged.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, MAX_CITIES);
};

/**
 * Per-country figures from the two market overviews (sale and rent), keyed by
 * ISO code. Totals are the overviews' own counts of live listings; nothing is
 * estimated. A country missing from an overview has no listings in it.
 */
export function combineMarketHubs(sale: MarketHub, rent: MarketHub): Record<string, CountryStats> {
  const saleBy = new Map(sale.countries.map((c) => [c.code, c]));
  const rentBy = new Map(rent.countries.map((c) => [c.code, c]));
  const out: Record<string, CountryStats> = {};
  for (const code of new Set([...saleBy.keys(), ...rentBy.keys()])) {
    const s = saleBy.get(code);
    const r = rentBy.get(code);
    out[code] = {
      sale: s?.count ?? 0,
      rent: r?.count ?? 0,
      total: (s?.count ?? 0) + (r?.count ?? 0),
      cities: cityCounts(s?.cities ?? [], r?.cities ?? []),
    };
  }
  return out;
}

/** Compact thousands: 1,240 → "1.2K". Exact below 1,000. */
export const formatCount = (n: number, locale?: string): string =>
  new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
