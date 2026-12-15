import { useMemo } from 'react';
import L from 'leaflet';
import type { Property, SavedSearch } from '@/types';
import { filterProperties } from '@/utils/propertyUtils';
import { decodeHtmlEntities } from '@/src/shared/utils/sanitize';
import { isInArea, parseSearchArea } from '../../domain/searchArea';

/**
 * The listed homes a saved search finds: inside its drawn area (and of its
 * listing type) when it has one, otherwise by its filters; and how many are new.
 */
export function useSearchMatches(search: SavedSearch, properties: Property[]) {
  const area = useMemo(() => parseSearchArea(search.drawnBoundsJSON, decodeHtmlEntities), [search.drawnBoundsJSON]);

  const mapBounds = useMemo(() => {
    if (!area) return null;
    try {
      return L.latLngBounds(area._southWest, area._northEast);
    } catch {
      return null;
    }
  }, [area]);

  const matching = useMemo(() => {
    if (!area) return filterProperties(properties, search.filters);
    const listingType = search.filters?.listingType;
    return properties.filter(p => {
      if (!p.lat || !p.lng || !isInArea(area, p.lat, p.lng)) return false;
      return !(listingType && listingType !== 'any' && p.listingType !== listingType);
    });
  }, [properties, search.filters, area]);

  const newCount = useMemo(() => {
    const seen = search.seenPropertyIds || [];
    return matching.filter(p => !seen.includes(p.id)).length;
  }, [matching, search.seenPropertyIds]);

  return { area, mapBounds, matching, newCount };
}
