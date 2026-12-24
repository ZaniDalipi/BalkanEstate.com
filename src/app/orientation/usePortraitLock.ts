import { useEffect } from 'react';
import { useMediaQuery } from '@/src/shared/hooks/useMediaQuery';
import { PHONE_LANDSCAPE_QUERY, isPhoneScreen, lockPortrait } from './portraitLock';

/**
 * Keeps phones upright. Tries the real orientation lock once on a phone
 * (works in the installed app on Android) and returns whether the phone is
 * still sideways, so the caller can cover the app until it is turned back.
 */
export function usePortraitLock(): boolean {
  const sideways = useMediaQuery(PHONE_LANDSCAPE_QUERY);

  useEffect(() => {
    if (typeof window === 'undefined' || !isPhoneScreen(window.screen)) return;
    void lockPortrait(window.screen.orientation);
  }, []);

  return sideways;
}
