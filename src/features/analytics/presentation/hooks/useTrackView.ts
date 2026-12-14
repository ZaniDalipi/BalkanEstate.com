import { useCallback, useEffect, useRef } from 'react';
import { API_URL } from '@/src/infrastructure/api/config';
import type { EntityType } from '../../domain/viewStats';
import { trackView as sendView, updateViewDuration, viewDurationPath } from '../../data/viewStatsApi';

interface UseTrackViewOptions {
  entityType: EntityType;
  entityId: string | undefined;
  enabled?: boolean;
}

/**
 * Records one view of a page when it opens, and how long the visitor stayed
 * when it closes (with `sendBeacon`, which survives the page unloading).
 * Tracking is best effort: a failure is ignored.
 */
export function useTrackView({ entityType, entityId, enabled = true }: UseTrackViewOptions) {
  const viewIdRef = useRef<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const hasTrackedRef = useRef<boolean>(false);

  const trackView = useCallback(async () => {
    if (!entityId || !enabled || hasTrackedRef.current) return;
    try {
      const response = await sendView(entityType, entityId, document.referrer);
      viewIdRef.current = response.viewId;
      hasTrackedRef.current = true;
      startTimeRef.current = Date.now();
    } catch {
      // Best effort: the page works the same without it.
    }
  }, [entityType, entityId, enabled]);

  const updateDuration = useCallback(async () => {
    if (!viewIdRef.current) return;
    try {
      await updateViewDuration(viewIdRef.current, Math.round((Date.now() - startTimeRef.current) / 1000));
    } catch {
      // Best effort.
    }
  }, []);

  useEffect(() => {
    if (entityId && enabled) trackView();

    return () => {
      if (!viewIdRef.current) return;
      const duration = Math.round((Date.now() - startTimeRef.current) / 1000);
      if (navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify({ duration })], { type: 'application/json' });
        navigator.sendBeacon(`${API_URL}${viewDurationPath(viewIdRef.current)}`, blob);
      } else {
        updateDuration();
      }
    };
  }, [entityId, enabled, trackView, updateDuration]);

  return { viewId: viewIdRef.current, isTracked: hasTrackedRef.current };
}
