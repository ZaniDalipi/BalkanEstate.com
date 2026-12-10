/**
 * The nearest ancestor of `el` that scrolls vertically, or null when the
 * window does. This app scrolls `<main>` (overflow-y: auto), not the window,
 * so scroll-driven animations must listen to that element.
 */
export const findScrollParent = (el: HTMLElement | null): HTMLElement | null => {
  for (let node = el?.parentElement ?? null; node; node = node.parentElement) {
    const overflowY = getComputedStyle(node).overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
};

const SCROLL_BOXES = new Set(['hidden', 'auto', 'scroll']);

/**
 * True when nothing between `el` and the element the page really scrolls
 * makes a scroll box of its own. A CSS scroll timeline follows the nearest
 * scroll box, and `overflow: hidden` counts as one even though it never
 * scrolls, so a wrapper like that would freeze the animation
 * (`overflow: clip` does not).
 */
export const scrollTimelineReachesScroller = (el: HTMLElement | null): boolean => {
  const scroller = findScrollParent(el);
  for (let node = el?.parentElement ?? null; node && node !== scroller; node = node.parentElement) {
    if (node === document.documentElement || node === document.body) break;
    const style = getComputedStyle(node);
    if (SCROLL_BOXES.has(style.overflowX) || SCROLL_BOXES.has(style.overflowY)) return false;
  }
  return true;
};
