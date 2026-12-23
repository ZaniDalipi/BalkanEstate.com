import { apiRequest, tokenService } from '@/src/infrastructure/api';
import { validateAirQualityResponse, type AirQualityResponse } from '../domain/airQuality';

export async function getAirQuality(propertyId: string): Promise<AirQualityResponse> {
  if (!propertyId || propertyId.trim() === '') {
    throw new Error('Property ID is required');
  }
  const data = await apiRequest<unknown>(`/properties/${propertyId}/air-quality`, { requiresAuth: tokenService.isSignedIn() });
  return validateAirQualityResponse(data);
}
