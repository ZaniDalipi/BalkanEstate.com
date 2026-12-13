import { useEffect, useState } from 'react';
import { contactBarVisible } from '../../../../../domain/residenceStory';

const top = (id: string): number | null => document.getElementById(id)?.getBoundingClientRect().top ?? null;

/** Fine steps, so the observer reports even small moves of a section. */
const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

/**
 * Whether the phone contact bar shows (see contactBarVisible). Re-measures,
 * at most once a frame, when the page scrolls (in the capture phase: the app
 * scrolls inside its main element), when the window resizes, and when the
 * contact section moves without a scroll, e.g. once a picture above it loads.
 */
export function useContactBarVisible(contactId: string): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      setVisible(contactBarVisible(top(contactId), window.innerHeight));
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
    return () => {
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [contactId]);
  return visible;
}
