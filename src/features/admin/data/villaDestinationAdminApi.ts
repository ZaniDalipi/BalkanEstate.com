/** Admin › Villa destinations (the home-page corridor). */
import { apiRequest, uploadRequest } from '@/src/infrastructure/api';

export interface AdminVillaDestination {
  _id: string;
  name: string;
  query: string;
  country: string;
  imageUrl?: string;
  imagePublicId?: string;
  imageCredit?: string;
  imageCreditUrl?: string;
  imageCity?: string;
  imageCountry?: string;
  lat: number;
  lng: number;
  zoom: number;
  displayOrder: number;
  isActive: boolean;
}

export type VillaDestinationInput = Omit<AdminVillaDestination, '_id'>;

export const getAdminVillaDestinations = async (): Promise<{
  destinations: AdminVillaDestination[];
  count: number;
}> => apiRequest('/admin/villa-destinations', { requiresAuth: true });

export const createVillaDestination = async (
  body: Partial<VillaDestinationInput>
): Promise<{ destination: AdminVillaDestination }> =>
  apiRequest('/admin/villa-destinations', { method: 'POST', body, requiresAuth: true });

export const updateVillaDestination = async (
  id: string,
  body: Partial<VillaDestinationInput>
): Promise<{ destination: AdminVillaDestination }> =>
  apiRequest(`/admin/villa-destinations/${id}`, { method: 'PATCH', body, requiresAuth: true });

export const deleteVillaDestination = async (id: string): Promise<{ message: string }> =>
  apiRequest(`/admin/villa-destinations/${id}`, { method: 'DELETE', requiresAuth: true });

export const importDefaultVillaDestinations = async (): Promise<{
  message: string;
  imported: number;
  skipped: number;
}> => apiRequest('/admin/villa-destinations/import-defaults', { method: 'POST', requiresAuth: true });

/** Upload a destination photo; returns where it is stored. */
export const uploadVillaDestinationImage = (form: FormData) =>
  uploadRequest<{ url: string; publicId: string }>('/admin/villa-destinations/upload-image', form);
