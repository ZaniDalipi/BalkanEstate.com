import { fetchLiveCityPrice, getOfficialSourceInfo } from '../infrastructure/officialPriceDataService';
import { citedSourceUrl } from '../domain/officialPriceSources';
import { CITY_RESEARCH_PRICES, COUNTRY_FALLBACK_RESEARCH } from '../domain/cityResearchPrices';

/**
 * Authoritative city average price: BIS live (3s timeout) → static research → country fallback.
 * This is the single source of truth for avgPricePerSqm across all city market data.
 */
export async function getAuthoritativePrice(city: string, country: string): Promise<{
  avgPricePerSqm: number;
  officialSourceName: string;
  officialSourceUrl: string;
  /** 'live' when fetched from the official source now, 'research' for the static figure. */
  basis: 'live' | 'research';
}> {
  const staticPrice = CITY_RESEARCH_PRICES[city] ?? COUNTRY_FALLBACK_RESEARCH[country] ?? 900;
  const sourceInfo = getOfficialSourceInfo(country);

  try {
    const live = await fetchLiveCityPrice(city, country);
    if (live && live.pricePerSqm > 0) {
      return {
        avgPricePerSqm: live.pricePerSqm,
        officialSourceName: live.sourceName,
        officialSourceUrl: live.sourceUrl,
        basis: 'live',
      };
    }
  } catch {
    // fall through
  }

  return {
    avgPricePerSqm: staticPrice,
    officialSourceName: sourceInfo.name,
    officialSourceUrl: citedSourceUrl(country) ?? '',
    basis: 'research',
  };
}
