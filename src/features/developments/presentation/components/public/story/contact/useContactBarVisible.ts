import { useEffect, useState } from 'react';
import { HERO_STAGE_ID, contactBarVisible } from '../../../../../domain/residenceStory';

const rect = (id: string): DOMRect | null => document.getElementById(id)?.getBoundingClientRect() ?? null;

/** Where the residence page opens on its full-screen hero (useIsDesktop). */
const HERO_QUERY = '(min-width: 768px)';

/** Fine steps, so the observer reports even small moves of a section. */
const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

/**
 * Whether the phone contact bar shows (see contactBarVisible). Re-measures,
 * at most once a frame, when the page scrolls (in the capture phase: the app
 * scrolls inside its main element), when the window resizes, and when the
 * contact section moves without a scroll, e.g. once a picture above it loads.
 * On tablets and up it also follows the full-screen hero, which may mount
 * after the bar (its pictures load first): until it is there, additions to
 * the page are watched for it, and once there it is observed like the section.
 */
export function useContactBarVisible(contactId: string): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      setVisible(contactBarVisible(rect(contactId)?.top ?? null, window.innerHeight, rect(HERO_STAGE_ID)?.bottom ?? null));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    document.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(schedule, { threshold: THRESHOLDS });
    const el = document.getElementById(contactId);
    if (el) observer?.observe(el);
    const watchHero = (): boolean => {
      const hero = document.getElementById(HERO_STAGE_ID);
      if (hero) observer?.observe(hero);
      return !!hero;
    };
    const wide = !!window.matchMedia?.(HERO_QUERY).matches;
    const additions = !wide || watchHero() || typeof MutationObserver === 'undefined'
      ? null
      : new MutationObserver(() => {
          if (!watchHero()) return;
          additions?.disconnect();
          schedule();
        });
    additions?.observe(document.body, { childList: true, subtree: true });
    return () => {
      additions?.disconnect();
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [contactId]);
  return visible;
}
