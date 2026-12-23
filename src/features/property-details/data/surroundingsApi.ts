import { apiRequest, tokenService } from '@/src/infrastructure/api';
import { validateSurroundingsResponse, type SurroundingsResponse } from '../domain/surroundings';

export async function getSurroundings(propertyId: string): Promise<SurroundingsResponse> {
  if (!propertyId || propertyId.trim() === '') {
    throw new Error('Property ID is required');
  }
  const data = await apiRequest<unknown>(`/properties/${propertyId}/surroundings`, { requiresAuth: tokenService.isSignedIn() });
  return validateSurroundingsResponse(data);
}
