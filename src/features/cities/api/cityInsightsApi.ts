import { apiRequest } from '@/src/infrastructure/api';
import { sanitizeCityPriceHistory } from '@/src/shared/utils/validation';
import type {
  CityPriceHistory,
  EconomicIndicators,
} from '@/src/shared/types/cityInsights.types';

export const getCityPriceHistory = async (
  city: string,
  country: string
): Promise<CityPriceHistory> => {
  const raw = await apiRequest<unknown>(
    `/cities/history/${encodeURIComponent(city)}/${encodeURIComponent(country)}`,
    { requiresAuth: false }
  );
  const history = sanitizeCityPriceHistory(raw);
  if (!history) throw new Error('The price history response was not valid');
  return history;
};

export const getEconomicIndicators = async (
  country: string
): Promise<EconomicIndicators> => {
  return apiRequest<EconomicIndicators>(
    `/cities/economic/${encodeURIComponent(country)}`,
    { requiresAuth: false }
  );
};
