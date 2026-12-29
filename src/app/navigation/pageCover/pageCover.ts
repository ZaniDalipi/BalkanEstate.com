/**
 * When the white loading screen between two pages may go. Pure, so the rules
 * can be tested without rendering.
 *
 * It stays until the part of the next page that will be seen is finished, so
 * the page appears once and complete.
 */

/** Phones and tablets; matches the media query in index.css (Tailwind's `lg`). */
export const COVERED_PAGES_QUERY = '(max-width: 1023.98px)';
/** Shorter than this it would be a flash, not a step from one page to the next. */
export const MIN_MS = 500;
/** The page must have stopped moving for this long: nothing jumps once it is seen. */
export const STILL_MS = 150;
/** Requests that change nothing in view (reviews, similar homes) hold it no longer than this. */
export const REQUESTS_MAX_MS = 600;
/** A page still loading after this shows itself, with its own placeholders. */
export const PAGE_MAX_MS = 3000;
/** The next page never came (no connection): give the current one back. */
export const GIVE_UP_MS = 10_000;

export interface CoverState {
  now: number;
  /** When the user asked for the next page. */
  since: number;
  /** When that page was put on screen, under the cover; null while it is still coming. */
  arrivedAt: number | null;
  /** Something is still being fetched, wherever on the page it belongs. */
  fetching: boolean;
  /** When the page last changed its layout or scroll position (`pageLayout`). */
  movedAt: number;
  /** No photo or placeholder in view is still loading (`pageInViewReady`). */
  inViewReady: boolean;
}

export function coverDone({ now, since, arrivedAt, movedAt, fetching, inViewReady }: CoverState): boolean {
  if (arrivedAt === null) return now - since >= GIVE_UP_MS;
  if (now - since < MIN_MS) return false;
  const waited = now - arrivedAt;
  const inPlace = inViewReady && now - movedAt >= STILL_MS;
  return (inPlace && (!fetching || waited >= REQUESTS_MAX_MS)) || waited >= PAGE_MAX_MS;
}
