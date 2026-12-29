import type { NavigationDirection } from '../navHistory';

/**
 * Which entrance the arriving page plays (`.be-page-fade[data-motion]` in
 * index.css). Phones and tablets move; desktops fade for all of them.
 *
 *  - `forward` / `back`: a short slide from the side the user is heading to;
 *  - `up`: rises like a sheet;
 *  - `photo`: stays put, because the tapped photo is flying into it;
 *  - `fade`: opacity only;
 *  - `none`: the browser has already animated this change itself.
 */
export type PageMotion = 'forward' | 'back' | 'up' | 'photo' | 'fade' | 'none';

/** How long page-level fixed bars stay out of the way; the slowest slide in index.css. */
export const SLIDE_MS = 340;
/** How long those bars take to fade in afterwards (`be-bar-enter`). */
export const BARS_MS = 220;
/** Below this width pages move; matches the media query in index.css (Tailwind's `lg`). */
export const MOVING_PAGES_QUERY = '(max-width: 1023.98px)';

interface PageMotionInput {
  direction: NavigationDirection;
  /** Safari's or Android's own back gesture already moved the pages. */
  animatedByBrowser: boolean;
  /** The photo tapped on the previous page is on its way into this one. */
  photoInFlight: boolean;
}

export function choosePageMotion({ direction, animatedByBrowser, photoInFlight }: PageMotionInput): PageMotion {
  if (animatedByBrowser) return 'none';
  if (direction === 'back') return 'back';
  if (photoInFlight) return 'photo';
  return direction === 'morph' ? 'fade' : direction;
}

interface PopstateInput {
  /** `PopStateEvent.hasUAVisualTransition`; undefined in browsers without it. */
  hasUAVisualTransition: boolean | undefined;
  /** One of the app's own back buttons (or its swipe) asked for this step. */
  askedByApp: boolean;
  isIOS: boolean;
}

/**
 * Whether the browser has already slid the pages for this history step. Older
 * iOS versions cannot say, so there every step the app did not ask for counts
 * as the edge swipe: no motion beats the same page sliding in twice.
 */
export function browserAnimatedStep({ hasUAVisualTransition, askedByApp, isIOS }: PopstateInput): boolean {
  if (hasUAVisualTransition !== undefined) return hasUAVisualTransition;
  return isIOS && !askedByApp;
}
