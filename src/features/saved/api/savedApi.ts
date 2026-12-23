// Saved API module
// Handles favorites and saved searches API calls

import { apiRequest } from '@/src/shared/api';
import type { Property, SavedSearch } from '@/src/shared/types';
import { initialFilters } from '@/src/shared/types/property.types';
import { transformBackendProperty } from '@/src/features/properties/api/propertyApi';

// --- Transformers ---

function transformBackendSavedSearch(backendSearch: any): SavedSearch {
  return {
    id: backendSearch.id || backendSearch._id,
    name: backendSearch.name,
    // Filters added since it was saved are at their default.
    filters: { ...initialFilters, ...backendSearch.filters },
    drawnBoundsJSON: backendSearch.drawnBoundsJSON,
    createdAt: new Date(backendSearch.createdAt).getTime(),
    lastAccessed: new Date(backendSearch.lastAccessed).getTime(),
    seenPropertyIds: backendSearch.seenPropertyIds || [],
    // Alert settings - default to enabled with instant frequency
    alertsEnabled: backendSearch.alertsEnabled ?? true,
    alertFrequency: backendSearch.alertFrequency || 'instant',
  };
}

// --- Favorites API ---

export const toggleSavedHome = async (
  propertyId: string,
  isSaved: boolean
): Promise<{ success: true }> => {
  await apiRequest('/favorites/toggle', {
    method: 'POST',
    body: { propertyId },
    requiresAuth: true,
  });

  return { success: true };
};

export const getFavorites = async (): Promise<Property[]> => {
  const response = await apiRequest<{ favorites: any[] }>('/favorites', {
    requiresAuth: true,
  });

  return response.favorites
    .filter((fav) => fav.propertyId)
    .map((fav) => transformBackendProperty(fav.propertyId));
};

// --- Agency Favorites API ---

export const toggleAgencyFavorite = async (
  agencyId: string
): Promise<{ isSaved: boolean }> => {
  const response = await apiRequest<{ isSaved: boolean }>('/agency-favorites/toggle', {
    method: 'POST',
    body: { agencyId },
    requiresAuth: true,
  });
  return response;
};

export const checkAgencyFavorite = async (
  agencyId: string
): Promise<boolean> => {
  const response = await apiRequest<{ isSaved: boolean }>(`/agency-favorites/check/${agencyId}`, {
    requiresAuth: true,
  });
  return response.isSaved;
};

export const getAgencyFavorites = async (): Promise<any[]> => {
  const response = await apiRequest<{ favorites: any[] }>('/agency-favorites', {
    requiresAuth: true,
  });
  return response.favorites
    .filter((fav) => fav.agencyId)
    .map((fav) => ({
      id: fav.agencyId.id || fav.agencyId._id,
      _id: fav.agencyId.id || fav.agencyId._id,
      name: fav.agencyId.name,
      slug: fav.agencyId.slug,
      logo: fav.agencyId.logo,
      city: fav.agencyId.city,
      country: fav.agencyId.country,
      totalAgents: fav.agencyId.totalAgents || 0,
      totalProperties: fav.agencyId.totalProperties || 0,
      isFeatured: fav.agencyId.isFeatured || false,
    }));
};

// --- Saved Searches API ---

export const addSavedSearch = async (search: SavedSearch): Promise<SavedSearch> => {
  const response = await apiRequest<{ savedSearch: any }>('/saved-searches', {
    method: 'POST',
    body: {
      name: search.name,
      filters: search.filters,
      drawnBoundsJSON: search.drawnBoundsJSON,
    },
    requiresAuth: true,
  });

  return transformBackendSavedSearch(response.savedSearch);
};

export const getSavedSearches = async (): Promise<SavedSearch[]> => {
  const response = await apiRequest<{ savedSearches: any[] }>('/saved-searches', {
    requiresAuth: true,
  });

  return response.savedSearches.map(transformBackendSavedSearch);
};

export const updateSavedSearchAccessTime = async (
  searchId: string,
  seenPropertyIds?: string[]
): Promise<{ success: true }> => {
  await apiRequest(`/saved-searches/${searchId}/access`, {
    method: 'PATCH',
    requiresAuth: true,
    body: seenPropertyIds ? { seenPropertyIds } : undefined,
  });

  return { success: true };
};

export const updateSavedSearch = async (searchId: string, name: string): Promise<SavedSearch> => {
  const response = await apiRequest<{ savedSearch: any }>(`/saved-searches/${searchId}`, {
    method: 'PUT',
    requiresAuth: true,
    body: { name },
  });

  return transformBackendSavedSearch(response.savedSearch);
};

export const deleteSavedSearch = async (searchId: string): Promise<void> => {
  await apiRequest(`/saved-searches/${searchId}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
};

export const updateSavedSearchAlerts = async (
  searchId: string,
  alertsEnabled: boolean,
  alertFrequency: 'instant' | 'daily' | 'weekly',
): Promise<SavedSearch> => {
  const response = await apiRequest<{ savedSearch: any }>(`/saved-searches/${searchId}/alerts`, {
    method: 'PATCH',
    requiresAuth: true,
    body: { alertsEnabled, alertFrequency },
  });

  return transformBackendSavedSearch(response.savedSearch);
};

export const deleteAllSavedSearches = async (): Promise<{ message: string }> =>
  apiRequest<{ message: string }>('/saved-searches/all', { method: 'DELETE', requiresAuth: true });

export interface SavedSearchCounts {
  id: string;
  /** Listings the search finds now. */
  total: number;
  /** Those listed since it was last opened. */
  fresh: number;
}

export const getSavedSearchCounts = async (signal?: AbortSignal): Promise<SavedSearchCounts[]> =>
  (await apiRequest<{ counts: SavedSearchCounts[] }>('/saved-searches/counts', { requiresAuth: true, signal })).counts;

export interface SavedSearchListings {
  listings: Property[];
  total: number;
}

/** What a saved search finds, by the same rules as its email alerts. */
export const getSavedSearchListings = async (searchId: string, signal?: AbortSignal): Promise<SavedSearchListings> => {
  const { properties, pagination } = await apiRequest<{ properties: unknown[]; pagination: { total: number } }>(
    `/saved-searches/${searchId}/listings`,
    { requiresAuth: true, signal },
  );
  return { listings: properties.map(transformBackendProperty), total: pagination.total };
};
