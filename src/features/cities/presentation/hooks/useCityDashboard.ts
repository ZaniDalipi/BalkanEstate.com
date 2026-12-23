import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useCityMarketData, useCitiesByCountry } from './useCityQueries';
import { useSuburbData, useCityImages, useCityGeoData } from './useSuburbQueries';
import { useCityPriceHistory, useEconomicIndicators } from './useCityInsights';
import { officialPriceSummary } from '../../domain/priceHistoryChart';

/**
 * Everything the city dashboard shows, for the city in the URL
 * (/explore-cities/:city/:country), and the official (BIS) summary derived
 * from the price history with our own recorded quarters left out.
 */
export function useCityDashboard() {
  const { city: cityParam, country: countryParam } = useParams();
  const params = cityParam && countryParam ? { city: cityParam, country: countryParam } : null;

  const market = useCityMarketData(params?.city, params?.country);
  const { data: countryCities } = useCitiesByCountry(params?.country);
  const suburbs = useSuburbData(params?.city, params?.country);
  const { data: cityImages } = useCityImages(params?.city, params?.country);
  const history = useCityPriceHistory(params?.city, params?.country);
  const { data: economicData } = useEconomicIndicators(params?.country);
  const { data: cityGeoData } = useCityGeoData(params?.city, params?.country);

  // Start at the top when the city changes.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [params?.city, params?.country]);

  const { latestPrice, yoy } = officialPriceSummary(history.data?.dataSource, history.data?.history);

  return {
    params,
    market,
    countryCities,
    suburbs,
    cityImages,
    history,
    economicData,
    cityGeoData,
    official: {
      latestPrice,
      yoy,
      sourceUrl: history.data?.fredUrl ?? null,
      available: latestPrice !== null,
    },
  };
}

export type CityDashboardData = ReturnType<typeof useCityDashboard>;
export type OfficialPrice = CityDashboardData['official'];
