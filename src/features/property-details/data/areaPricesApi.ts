import { apiRequest, tokenService } from '@/src/infrastructure/api';
import { validateAreaPricesResponse, type AreaPricesResponse } from '../domain/areaPrices';

export async function getAreaPrices(propertyId: string): Promise<AreaPricesResponse> {
  if (!propertyId || propertyId.trim() === '') {
    throw new Error('Property ID is required');
  }
  const data = await apiRequest<AreaPricesResponse>(`/properties/${propertyId}/area-prices`, { requiresAuth: tokenService.isSignedIn() });
  return validateAreaPricesResponse(data);
}
