import { useCallback, useMemo, useRef, useState } from 'react';
import type { Property } from '@/src/shared/types';
import { otherActive, useRelatedListings } from '@/src/features/properties';
import { paths } from '@/src/app/router/paths';
import { navigate } from '@/src/app/router/navigation';

/** Hold the seller this long to see the agent's other listings. */
const LONG_PRESS_MS = 500;

/**
 * The contact bar's seller button: a tap opens the agent's profile; a long press shows a
 * peek at the agent's other listings instead (and swallows the click that follows).
 */
export function useSellerPreview(property: Property) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const isAgent = property.seller?.type === 'agent';

  const openProfile = useCallback(() => {
    if (property.seller?.type !== 'agent') return;
    navigate(paths.agent(property.seller?.agentId || property.sellerId));
  }, [property.seller, property.sellerId]);

  const pressStart = useCallback(() => {
    if (!isAgent) return;
    fired.current = false;
    timer.current = setTimeout(() => {
      fired.current = true;
      setOpen(true);
      if (navigator.vibrate) navigator.vibrate(8);
    }, LONG_PRESS_MS);
  }, [isAgent]);

  const pressEnd = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const click = useCallback(() => {
    if (fired.current) {
      fired.current = false;
      return;
    }
    openProfile();
  }, [openProfile]);

  // Other active listings from the same agent, for the long-press preview
  const { listings: agentListings } = useRelatedListings(isAgent ? { sellerId: property.sellerId } : null);
  const others = useMemo(() => otherActive(property.id, agentListings, 6), [property.id, agentListings]);

  return { open, close: () => setOpen(false), others, isAgent, openProfile, pressStart, pressEnd, click };
}

export type SellerPreview = ReturnType<typeof useSellerPreview>;
