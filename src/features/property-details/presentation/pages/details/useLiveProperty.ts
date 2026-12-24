import { useEffect, useMemo } from 'react';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useRealtimeProperties, useProperty } from '@/src/features/properties';
import { useTrackView } from '@/src/features/analytics';
import { useRecentlyViewed } from '@/src/hooks/useRecentlyViewed';
import { paths } from '@/src/app/router/paths';
import { navigate } from '@/src/app/router/navigation';

/**
 * The listing as the page shows it: the copy handed over (shown at once), merged with the
 * fetched record once it arrives (fresh fields such as a generated video). Also counts the
 * view, remembers the listing for the home page carousel, and follows realtime changes:
 * an update refreshes, a delete goes back to the list it came from.
 */
export function useLiveProperty(cached: Property): Property {
  const { fetchProperties } = useAppContext();
  const { property: fresh } = useProperty(cached?.id, { enablePolling: false });
  const property = useMemo(() => (fresh ? { ...cached, ...fresh } : cached), [fresh, cached]);

  useTrackView({ entityType: 'property', entityId: property.id, enabled: !!property.id });

  // Re-runs once the fetched record arrives: the first pass often sees only the card's
  // copy, which on a shared link has no seller, and the carousel would keep that forever.
  const { trackView } = useRecentlyViewed();
  useEffect(() => {
    if (property?.id) trackView(property);
  }, [property?.id, fresh]); // eslint-disable-line react-hooks/exhaustive-deps

  useRealtimeProperties({
    onPropertyUpdated: (data) => {
      if (data.propertyId === property.id) fetchProperties?.();
    },
    onPropertyDeleted: (data) => {
      if (data.propertyId === property.id) {
        navigate(property.listingType === 'rent' ? paths.rentals() : paths.search(), { direction: 'back', replace: true });
      }
    },
  });

  return property;
}
