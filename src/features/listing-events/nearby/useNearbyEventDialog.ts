import { useEffect, useMemo, useState } from 'react';
import { useRouteView } from '@/src/app/router/useRouteView';
import { useVisitorLocation } from '@/src/features/business-directory/hooks/useVisitorLocation';
import { otherLayerOpen } from '@/src/features/hints/utils/otherLayerOpen';
import { useNearbyEvents } from '../hooks/useNearbyEvents';
import { useApproximateLocation } from '../hooks/useApproximateLocation';
import type { NearbyEventListing } from '../api/eventFeedApi';
import { pickNearbyEvent, roundPosition, type NearbyPick } from './nearbyRules';
import { useNearbyEventStore } from './nearbyStore';

/** Let the page settle before asking for attention. */
const OPEN_DELAY_MS = 2500;
/** While another dialog is up, look again this often. */
const RETRY_MS = 2000;

/**
 * Which nearby open house or auction to tell the visitor about, if any.
 *
 * Where the visitor is: the browser's position when they already allowed it
 * for this site (the page never asks), else Cloudflare's IP estimate
 * (functions/visitor-location.ts). Either is rounded to ~1 km before it is
 * sent. Shown on the home and search pages (not on a listing, not while
 * someone fills in a form), once per event, at most once per visit, and never
 * on top of another dialog.
 */
export function useNearbyEventDialog() {
  const route = useRouteView();
  const browsing = (route.view === 'home' || route.view === 'search') && !route.detail;
  const { location } = useVisitorLocation();
  // The browser's own position only if the visitor already allowed it (never
  // asked for); otherwise the IP estimate, so everyone gets the suggestion.
  const precise = location.status === 'ready' ? roundPosition(location.position) : null;
  const approximate = useApproximateLocation(browsing && precise === null);
  const position = !browsing ? null : precise ?? approximate.data ?? null;
  const isApproximate = precise === null && position !== null;
  const { data } = useNearbyEvents(position);
  const { seen, hiddenThisVisit, markSeen, hideForVisit } = useNearbyEventStore();
  const [shown, setShown] = useState<NearbyPick<NearbyEventListing> | null>(null);

  const candidate = useMemo(
    () => (data && !hiddenThisVisit && !shown ? pickNearbyEvent(data, new Set(seen), new Date()) : null),
    [data, hiddenThisVisit, shown, seen],
  );

  useEffect(() => {
    if (!candidate || !browsing) return undefined;
    let timer: number | undefined;
    const tryOpen = () => {
      if (otherLayerOpen()) {
        timer = window.setTimeout(tryOpen, RETRY_MS);
        return;
      }
      markSeen(candidate.key);
      setShown(candidate);
    };
    timer = window.setTimeout(tryOpen, OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [candidate, browsing, markSeen]);

  const close = () => {
    hideForVisit();
    setShown(null);
  };
  return { shown, close, isApproximate };
}
