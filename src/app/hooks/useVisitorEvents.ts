import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { hasConsentFor } from '@/src/shared/utils/cookieConsent';
import { forgetVisit, recordVisitorEvent } from '@/src/shared/analytics/visitorEvents';

/** A page counts once it stayed this long, so the ones that only lead on to another are left out. */
const STAYED_MS = 800;
const ADMIN_PAGE = /^\/[a-z]{2}\/admin(\/|$)/;

/** Counts the pages a visitor opens and the buttons marked with `data-track`, while they allow it. */
export const useVisitorEvents = (allowed: boolean): void => {
  const { pathname } = useLocation();
  const counted = allowed && !ADMIN_PAGE.test(pathname);

  useEffect(() => {
    if (!counted) return undefined;
    const timer = setTimeout(() => recordVisitorEvent('page_view'), STAYED_MS);
    return () => clearTimeout(timer);
  }, [counted, pathname]);

  useEffect(() => {
    if (!allowed) {
      // `allowed` is always false for a moment when a page loads: only the stored choice ends the visit
      if (!hasConsentFor('analytics')) forgetVisit();
      return undefined;
    }
    const onClick = (event: MouseEvent): void => {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-track]:not(:disabled)') : null;
      if (button?.dataset.track) recordVisitorEvent('button_click', button.dataset.track);
    };
    // On the way down, because some buttons stop the click there
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [allowed]);
};
