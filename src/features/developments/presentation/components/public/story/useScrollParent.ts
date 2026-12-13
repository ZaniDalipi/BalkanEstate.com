import { useLayoutEffect, useRef, type RefObject } from 'react';

/** The nearest ancestor that scrolls vertically; null means the window. */
export const scrollParent = (el: HTMLElement | null): HTMLElement | null => {
  let node = el?.parentElement ?? null;
  while (node && node !== document.body) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
};

/**
 * A ref to what scrolls `target`, for framer-motion's `useScroll({ container })`:
 * the app scrolls inside its main element, so tracking the window would never move.
 */
export function useScrollParent(target: RefObject<HTMLElement | null>): RefObject<HTMLElement | null> {
  const container = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    container.current = scrollParent(target.current);
  }, [target]);
  return container;
}
