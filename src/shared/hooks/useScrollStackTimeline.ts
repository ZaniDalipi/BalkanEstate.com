import { useLayoutEffect, useState, type RefObject } from 'react';
import { scrollStackRanges } from '../utils/scrollStackRanges';
import { findScrollParent } from '../utils/scrollParent';

/**
 * Can the browser run scroll-linked motion as CSS scroll-driven animations
 * (Safari 26+, Chrome 115+)? Firefox and older Safari keep the JS versions.
 */
export const supportsScrollDrivenAnimations = (): boolean =>
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('animation-timeline: --be-stack') &&
  CSS.supports('animation-range: cover 0px cover 1px');

/**
 * Drives a sticky scroll stack from CSS (see `.be-stack-list` in index.css):
 * measures the list's slots (its children) and writes each one's
 * `--stack-start` / `--stack-end` range, again whenever a slot or the
 * scrollport changes size. Returns whether the CSS path is in use; when it is
 * not, the caller keeps its JS scroll animation.
 *
 * Why: a scale set from JS on every scroll tick lands a frame behind Safari's
 * threaded scrolling, and WebKit re-rasterises the whole card at each new
 * scale. As a CSS animation it is in step with the scroll and the layer is
 * painted once.
 */
export function useScrollStackTimeline(listRef: RefObject<HTMLElement | null>, fraction: number, enabled = true): boolean {
  const [supported] = useState(supportsScrollDrivenAnimations);
  const active = supported && enabled;

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!active || !list) return undefined;
    const scroller = findScrollParent(list);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const slots = Array.from(list.children) as HTMLElement[];
      const viewport = scroller?.clientHeight ?? window.innerHeight;
      const ranges = scrollStackRanges(
        slots.map((s) => s.offsetHeight),
        parseFloat(getComputedStyle(list).paddingTop) || 0,
        viewport,
        fraction,
      );
      slots.forEach((slot, i) => {
        slot.style.setProperty('--stack-start', `${ranges[i].start}px`);
        slot.style.setProperty('--stack-end', `${ranges[i].end}px`);
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    resize?.observe(list);
    Array.from(list.children).forEach((c) => resize?.observe(c));
    if (scroller) resize?.observe(scroller);
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      resize?.disconnect();
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [listRef, fraction, active]);

  return active;
}
