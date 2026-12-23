// A seller's changes to their listings: create, edit, renew, mark sold / rented /
// available, move between roles, delete, the rental history, and photo uploads.
// Same paths and bodies as the old `services/apiService` calls; through the
// shared HTTP client (bearer token, refresh on 401, CSRF on writes).
import { apiRequest, uploadRequest } from '@/src/infrastructure/api';
import type { Property } from '@/src/shared/types';
import { transformBackendProperty } from '../domain/propertyFromRecord';
import { transformToBackendProperty } from '../domain/propertyToRecord';
import type { PropertyRecord } from '../domain/propertyRecord';

const auth = { requiresAuth: true } as const;

/** The seller's plan usage after a change that frees or takes a listing slot. */
export type SubscriptionUsage = Record<string, unknown>;

type PropertyReply = { property: PropertyRecord };
const one = async (reply: Promise<PropertyReply>): Promise<Property> => transformBackendProperty((await reply).property);

export const createListing = async (property: Property): Promise<{ property: Property; updatedSubscription?: SubscriptionUsage }> => {
  const reply = await apiRequest<PropertyReply & { updatedSubscription?: SubscriptionUsage }>('/properties', {
    ...auth, method: 'POST', body: transformToBackendProperty(property),
  });
  return { property: transformBackendProperty(reply.property), updatedSubscription: reply.updatedSubscription };
};

export const updateListing = (property: Property): Promise<Property> =>
  one(apiRequest<PropertyReply>(`/properties/${property.id}`, { ...auth, method: 'PUT', body: transformToBackendProperty(property) }));

export const deleteProperty = async (propertyId: string): Promise<{ updatedSubscription?: SubscriptionUsage }> => {
  const reply = await apiRequest<{ message: string; updatedSubscription?: SubscriptionUsage }>(`/properties/${propertyId}`, { ...auth, method: 'DELETE' });
  return { updatedSubscription: reply.updatedSubscription };
};

export const markPropertyAsSold = (propertyId: string): Promise<Property> =>
  one(apiRequest<PropertyReply>(`/properties/${propertyId}/mark-sold`, { ...auth, method: 'PATCH' }));

/** Only the details that were given are sent; none sends no body. */
export const markPropertyAsRented = (propertyId: string, rentedUntil?: string, tenantName?: string, notes?: string): Promise<Property> => {
  const body: Record<string, string> = {};
  if (rentedUntil) body.rentedUntil = rentedUntil;
  if (tenantName) body.tenantName = tenantName;
  if (notes) body.notes = notes;
  return one(apiRequest<PropertyReply>(`/properties/${propertyId}/mark-rented`, {
    ...auth, method: 'PATCH', body: Object.keys(body).length > 0 ? body : undefined,
  }));
};

export const markPropertyAsAvailable = (propertyId: string): Promise<Property> =>
  one(apiRequest<PropertyReply>(`/properties/${propertyId}/mark-available`, { ...auth, method: 'PATCH' }));

export const reassignPropertyRole = async (
  propertyId: string,
  role: 'agent' | 'private_seller',
): Promise<{ property: Property; updatedSubscription?: SubscriptionUsage }> => {
  const reply = await apiRequest<PropertyReply & { updatedSubscription?: SubscriptionUsage }>(`/properties/${propertyId}/reassign-role`, {
    ...auth, method: 'PATCH', body: { role },
  });
  return { property: transformBackendProperty(reply.property), updatedSubscription: reply.updatedSubscription };
};

export interface RenewAnswer {
  success: boolean;
  message: string;
  property?: Property;
  lastRenewed?: string;
  canRenewAt?: string;
  code?: string;
  hoursRemaining?: number;
  minutesRemaining?: number;
}

/** Moves the listing back to the top; the server says when it can be renewed next. */
export const renewProperty = (propertyId: string): Promise<RenewAnswer> =>
  apiRequest<RenewAnswer>(`/properties/${propertyId}/renew`, { ...auth, method: 'PATCH' });

export interface RentalHistoryEntryInput {
  startDate: string;
  endDate: string;
  monthlyRent: number;
  tenantName?: string;
  notes?: string;
}

export const addRentalHistoryEntry = (propertyId: string, entry: RentalHistoryEntryInput): Promise<Property> =>
  one(apiRequest<PropertyReply>(`/properties/${propertyId}/rental-history`, { ...auth, method: 'POST', body: entry }));

export const deleteRentalHistoryEntry = (propertyId: string, entryId: string): Promise<Property> =>
  one(apiRequest<PropertyReply>(`/properties/${propertyId}/rental-history/${entryId}`, { ...auth, method: 'DELETE' }));

export interface UploadedImage {
  url: string;
  publicId: string;
  tag: string;
}

/**
 * Uploads listing photos in one request. With a listing id they are filed under
 * that listing; without one, in the seller's temporary folder.
 */
export const uploadPropertyImages = async (images: File[], propertyId?: string): Promise<UploadedImage[]> => {
  const form = new FormData();
  images.forEach((image) => form.append('images', image));
  if (propertyId) form.append('propertyId', propertyId);
  const endpoint = propertyId ? `/properties/${propertyId}/upload-images` : '/properties/upload-images';
  return (await uploadRequest<{ images: UploadedImage[] }>(endpoint, form)).images;
};
