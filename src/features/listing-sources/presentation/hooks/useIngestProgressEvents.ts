import { useEffect } from 'react';
import { socketService } from '@/src/infrastructure/realtime/socketService';
import type { ListingIngestProgressEvent } from '../../domain/ingestProgress';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';

/**
 * Calls `onEvent` for every feed progress event while `enabled`. The events
 * come over the app's signed-in socket (socketService), so there is one
 * connection for the whole app.
 */
export const useIngestProgressEvents = (
  onEvent: (event: ListingIngestProgressEvent) => void,
  enabled = true,
): void => {
  const latest = useLatestRef(onEvent);
  useEffect(() => {
    if (!enabled) return undefined;
    return socketService.onListingIngestProgress<ListingIngestProgressEvent>((event) => latest.current(event));
  }, [enabled, latest]);
};
