import { apiRequest } from '@/src/shared/api';
import type { Property } from '@/src/shared/types';
import type { ListingAuction } from '@/src/shared/types/property.types';
import { transformBackendProperty } from '@/src/features/properties/api/propertyApi';

/**
 * Set (object) or remove (null) the auction of one of the seller's listings,
 * leaving every other field as it is. The server checks the details again.
 */
export async function saveListingAuction(propertyId: string, auction: ListingAuction | null): Promise<Property> {
  const response = await apiRequest<{ property: unknown }>(`/properties/${propertyId}`, {
    method: 'PUT',
    body: { auction },
    requiresAuth: true,
  });
  return transformBackendProperty(response.property);
}
