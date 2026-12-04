import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Property } from '@/src/shared/types';
import { savedKeys } from '../../data/savedKeys';
import { transformBackendProperty } from '@/src/features/properties';
import { getFavoriteRows, toggleFavorite } from '../../data/savedApi';
import { isSavedHome, toggledHomes } from '../../domain/savedHomes';
import { updateSavedHomes } from './savedCache';

const NONE: Property[] = [];

// Seeded at sign-in (see savedCache); the query never fetches on its own.
const homesQuery = {
  queryKey: savedKeys.homes(),
  queryFn: async () => (await getFavoriteRows()).map(transformBackendProperty),
  enabled: false,
  staleTime: Infinity,
  gcTime: Infinity,
} as const;

/** The signed-in user's saved homes, newest first (empty when signed out). */
export function useSavedHomes(): Property[] {
  return useQuery(homesQuery).data ?? NONE;
}

/** Whether this home is saved; re-renders only when that answer changes. */
export function useIsSavedHome(propertyId: string | undefined): boolean {
  return useQuery({ ...homesQuery, select: (homes: Property[]) => isSavedHome(homes, propertyId) }).data ?? false;
}

/**
 * Saves or unsaves a home: the list changes at once, then the server is told;
 * if it fails the change is undone without a message.
 */
export function useToggleSavedHome(): (property: Property) => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(async (property: Property) => {
    updateSavedHomes(queryClient, homes => toggledHomes(homes, property));
    try {
      await toggleFavorite(property.id);
    } catch {
      updateSavedHomes(queryClient, homes => toggledHomes(homes, property));
    }
  }, [queryClient]);
}
