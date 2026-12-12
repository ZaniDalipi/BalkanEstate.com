import { useEffect, useState } from 'react';

/** Read a media query once, defensively (SSR and jsdom have no matchMedia). */
function readQuery(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

/**
 * Subscribes to a CSS media query from JS.
 *
 * Used where a breakpoint alone can't express the rule — e.g. slider geometry
 * has to be a real number (thumb diameter in px) that the pointer maths uses,
 * not just a class name.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => readQuery(query));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    let mql: MediaQueryList;
    try {
      mql = window.matchMedia(query);
    } catch {
      return;
    }

    const onChange = () => setMatches(mql.matches);
    onChange(); // resync in case the query changed between render and effect

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    // Safari < 14 only has the deprecated listener API.
    if (typeof mql.addListener === 'function') {
      mql.addListener(onChange);
      return () => mql.removeListener(onChange);
    }
    return;
  }, [query]);

  return matches;
}

/**
 * True when the primary input is a fingertip (phones, tablets) rather than a
 * mouse. A fingertip covers ~9mm of screen, so controls it drives need ~44px
 * of target where a cursor is happy with 20px.
 */
export function useCoarsePointer(): boolean {
  return useMediaQuery('(pointer: coarse)');
}

/**
 * A phone (or small tablet) turned sideways: wide enough for the desktop
 * layout, but only ~400px tall. Same query as the `landscape:` Tailwind
 * variant in src/index.css — keep the two in step.
 *
 * `min-width: 568px` (the narrowest phone held sideways) keeps a portrait
 * phone out: opening its keyboard shrinks the viewport to ~430×400, which is
 * "landscape" and short, and would flip forms into the two-column layout.
 */
export const SHORT_LANDSCAPE_QUERY = '(orientation: landscape) and (max-height: 500px) and (min-width: 568px)';

/** True on a short landscape viewport (see SHORT_LANDSCAPE_QUERY). */
export function useShortLandscape(): boolean {
  return useMediaQuery(SHORT_LANDSCAPE_QUERY);
}

/**
 * A desktop: a mouse or trackpad and at least the md breakpoint. A phone held
 * sideways is wide enough for the desktop layout but still a fingertip
 * device, so it does not count.
 */
export const DESKTOP_POINTER_QUERY = '(min-width: 768px) and (hover: hover) and (pointer: fine)';

/** True on a desktop (see DESKTOP_POINTER_QUERY). */
export function useDesktopPointer(): boolean {
  return useMediaQuery(DESKTOP_POINTER_QUERY);
}

/** True when the visitor asked the OS to reduce motion. */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

export default useMediaQuery;
