import { apiRequest } from '@/src/infrastructure/api';
import type { PropertyValuation, ValuationInput } from '../domain/valuation';

interface ValuationResponse {
  success: boolean;
  data: PropertyValuation;
}

interface ValuationHistoryResponse {
  success: boolean;
  count: number;
  data: PropertyValuation[];
}

/**
 * Create a new property valuation
 */
export const createValuation = async (input: ValuationInput): Promise<PropertyValuation> => {
  const response = await apiRequest<ValuationResponse>('/valuations', {
    method: 'POST',
    body: input,
  });

  return response.data;
};

/**
 * Get user's valuation history
 */
export const getValuationHistory = async (limit = 10): Promise<PropertyValuation[]> => {
  const response = await apiRequest<ValuationHistoryResponse>(
    `/valuations/user/history?limit=${limit}`,
    { requiresAuth: true }
  );
  return response.data;
};
