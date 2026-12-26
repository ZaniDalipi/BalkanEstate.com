import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { searchArea } from '@/src/features/search/domain/databaseSearch';
import { agencyKeys } from '../api/agencyKeys';
import { getAgencyMap } from '../api/agencyListingsApi';

export interface MapViewport {
  /** Leaflet's bounds as JSON; null until the map has reported them. */
  boundsJSON: string | null;
  zoom: number;
}

/** What to draw for the part of the agency's map in view. */
export function useAgencyMap(agencyId: string, { boundsJSON, zoom }: MapViewport) {
  const area = useMemo(() => searchArea(boundsJSON), [boundsJSON]);
  return useQuery({
    queryKey: agencyKeys.map(agencyId, { area, zoom }),
    queryFn: ({ signal }) => {
      if (!area) throw new Error('The map has no size yet');
      return getAgencyMap(agencyId, area, zoom, signal);
    },
    enabled: area !== null,
    // The bubbles on screen stay until the new counts replace them.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}
