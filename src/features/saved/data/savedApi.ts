// Saved homes (favorites), saved agencies and saved searches.

import { apiRequest } from '@/src/infrastructure/api';
import type { SavedSearch } from '@/src/shared/types';
import { toSavedSearch, type SavedSearchRow } from '../domain/savedSearches';
import type { SavedAgency } from '../domain/savedAgency';

// --- Favorites API ---

/** Saves the home, or removes it when it was saved (the server toggles). */
export const toggleFavorite = async (propertyId: string): Promise<void> => {
  await apiRequest('/favorites/toggle', {
    method: 'POST',
    body: { propertyId },
    requiresAuth: true,
  });
};

/** The saved listings as the API sends them (the caller maps them to Property). */
export const getFavoriteRows = async (): Promise<unknown[]> => {
  const response = await apiRequest<{ favorites: { propertyId?: unknown }[] }>('/favorites', {
    requiresAuth: true,
  });
  return response.favorites.flatMap(fav => (fav.propertyId ? [fav.propertyId] : []));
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

interface AgencyRef {
  id?: string;
  _id?: string;
  name: string;
  slug?: string;
  logo?: string;
  city?: string;
  country?: string;
  totalAgents?: number;
  totalProperties?: number;
  isFeatured?: boolean;
}

export const getAgencyFavorites = async (): Promise<SavedAgency[]> => {
  const response = await apiRequest<{ favorites: { agencyId?: AgencyRef | null }[] }>('/agency-favorites', {
    requiresAuth: true,
  });
  return response.favorites
    .flatMap(fav => (fav.agencyId ? [fav.agencyId] : []))
    .map(agency => ({
      id: agency.id || agency._id || '',
      _id: agency.id || agency._id || '',
      name: agency.name,
      slug: agency.slug,
      logo: agency.logo,
      city: agency.city,
      country: agency.country,
      totalAgents: agency.totalAgents || 0,
      totalProperties: agency.totalProperties || 0,
      isFeatured: agency.isFeatured || false,
    }));
};

// --- Saved Searches API ---

export const addSavedSearch = async (search: SavedSearch): Promise<SavedSearch> => {
  const response = await apiRequest<{ savedSearch: SavedSearchRow }>('/saved-searches', {
    method: 'POST',
    body: {
      name: search.name,
      filters: search.filters,
      drawnBoundsJSON: search.drawnBoundsJSON,
    },
    requiresAuth: true,
  });
  return toSavedSearch(response.savedSearch);
};

export const getSavedSearches = async (): Promise<SavedSearch[]> => {
  const response = await apiRequest<{ savedSearches: SavedSearchRow[] }>('/saved-searches', {
    requiresAuth: true,
  });
  return response.savedSearches.map(toSavedSearch);
};

export const updateSavedSearchAccessTime = async (
  searchId: string,
  seenPropertyIds?: string[]
): Promise<void> => {
  await apiRequest(`/saved-searches/${searchId}/access`, {
    method: 'PATCH',
    requiresAuth: true,
    body: seenPropertyIds ? { seenPropertyIds } : undefined,
  });
};

export const updateSavedSearch = async (searchId: string, name: string): Promise<SavedSearch> => {
  const response = await apiRequest<{ savedSearch: SavedSearchRow }>(`/saved-searches/${searchId}`, {
    method: 'PUT',
    requiresAuth: true,
    body: { name },
  });
  return toSavedSearch(response.savedSearch);
};

export const updateSavedSearchAlerts = async (
  searchId: string,
  alertsEnabled: boolean,
  alertFrequency: 'instant' | 'daily' | 'weekly'
): Promise<SavedSearch> => {
  const response = await apiRequest<{ savedSearch: SavedSearchRow }>(`/saved-searches/${searchId}/alerts`, {
    method: 'PATCH',
    requiresAuth: true,
    body: { alertsEnabled, alertFrequency },
  });
  return toSavedSearch(response.savedSearch);
};

export const deleteSavedSearch = async (searchId: string): Promise<void> => {
  await apiRequest(`/saved-searches/${searchId}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
};

export const deleteAllSavedSearches = async (): Promise<{ message: string }> =>
  apiRequest<{ message: string }>('/saved-searches/all', {
    method: 'DELETE',
    requiresAuth: true,
  });

export interface SavedSearchCounts {
  id: string;
  /** Listings the search finds now. */
  total: number;
  /** Those listed since it was last opened. */
  fresh: number;
}

export const getSavedSearchCounts = async (signal?: AbortSignal): Promise<SavedSearchCounts[]> =>
  (await apiRequest<{ counts: SavedSearchCounts[] }>('/saved-searches/counts', { requiresAuth: true, signal })).counts;

/** A listing row as the server sends it; turned into a `Property` by the caller. */
export interface SavedSearchListingsReply {
  properties: unknown[];
  total: number;
}

/** What a saved search finds, by the same rules as its email alerts. */
export const getSavedSearchListings = async (searchId: string, signal?: AbortSignal): Promise<SavedSearchListingsReply> => {
  const { properties, pagination } = await apiRequest<{ properties: unknown[]; pagination: { total: number } }>(
    `/saved-searches/${searchId}/listings`,
    { requiresAuth: true, signal },
  );
  return { properties, total: pagination.total };
};
