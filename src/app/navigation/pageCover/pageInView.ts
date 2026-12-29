/** Whether the part of the page the user is about to see is finished, and in place. */

/** What pages show in place of content that is still loading. */
const PLACEHOLDERS = '.animate-shimmer, .animate-pulse, .be-circle-spinner';
/** Smaller ones are decoration: a pulsing "live" dot, a circle inside a button. */
const MIN_PLACEHOLDER_WIDTH = 40;

function isInView(el: Element, minWidth = 1): boolean {
  const { width, height, top, left, bottom, right } = el.getBoundingClientRect();
  return width >= minWidth && height > 0
    && bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth;
}

/**
 * True when no photo in view is still loading (a failed one counts as done) and
 * no placeholder is showing. A photo that already has a copy beneath it is
 * marked `data-has-preview` and is not waited for.
 */
export function pageInViewReady(root: ParentNode): boolean {
  const loadingPhoto = Array.from(root.querySelectorAll('img'))
    .some((img) => !img.complete && !img.hasAttribute('data-has-preview') && isInView(img));
  return !loadingPhoto
    && !Array.from(root.querySelectorAll(PLACEHOLDERS)).some((el) => isInView(el, MIN_PLACEHOLDER_WIDTH));
}

/**
 * The page's layout in short. While it differs from one look to the next, parts
 * are still being added or the scroll position is still being restored.
 */
export function pageLayout(root: HTMLElement): string {
  const scrollers = [root, ...Array.from(root.querySelectorAll('[data-scroll-container]'))];
  return [
    root.getElementsByTagName('*').length,
    ...scrollers.map((el) => `${Math.round(el.scrollTop)}/${el.scrollHeight}`),
  ].join(' ');
}
