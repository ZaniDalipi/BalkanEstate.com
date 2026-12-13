import { apiRequest } from '@/src/infrastructure/api';
import type { ListingAuction } from '@/src/shared/types/property.types';

/**
 * Set (object) or remove (null) the auction of one of the seller's listings,
 * leaving every other field as it is. The server checks the details again.
 * Returns the saved property as the API sends it.
 */
export async function saveListingAuction(propertyId: string, auction: ListingAuction | null): Promise<unknown> {
  const response = await apiRequest<{ property: unknown }>(`/properties/${propertyId}`, {
    method: 'PUT',
    body: { auction },
    requiresAuth: true,
  });
  return response.property;
}
