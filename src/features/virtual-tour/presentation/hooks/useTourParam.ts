import { useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { goBack, navigate } from '@/src/app/router/navigation';

/** `?tour=1` (from the first room) or `?tour=<room id>`. */
export const TOUR_PARAM = 'tour';
/** History-state marker: this entry was pushed by `open()`, so Back closes the tour. */
const TOUR_STATE = 'beUnitTour';

/**
 * Whether the 360° tour is open, in the address: a phone's Back gesture closes
 * the tour instead of leaving the apartment, and an open tour can be shared.
 */
export function useTourParam() {
  const { pathname, search, state } = useLocation();
  const room = new URLSearchParams(search).get(TOUR_PARAM);
  const pushedByUs = !!(state as Record<string, unknown> | null)?.[TOUR_STATE];

  const urlWith = useCallback(
    (value: string | null) => {
      // Filters are mirrored outside the router, so the address bar can be ahead of it.
      const params = new URLSearchParams(window.location.pathname === pathname ? window.location.search : search);
      if (value) params.set(TOUR_PARAM, value);
      else params.delete(TOUR_PARAM);
      const query = params.toString();
      return `${pathname}${query ? `?${query}` : ''}`;
    },
    [pathname, search]
  );
  const open = useCallback(
    (roomId?: string) => navigate(urlWith(roomId ?? '1'), { state: { ...(state as object | null), [TOUR_STATE]: true }, inPage: true }),
    [state, urlWith]
  );
  const close = useCallback(() => {
    if (pushedByUs) goBack(urlWith(null));
    else navigate(urlWith(null), { state, replace: true, inPage: true });
  }, [pushedByUs, state, urlWith]);

  return { isOpen: !!room, roomId: room && room !== '1' ? room : undefined, open, close };
}
