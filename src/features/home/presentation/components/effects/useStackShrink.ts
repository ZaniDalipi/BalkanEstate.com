import { useEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { findScrollParent } from '@/src/shared/utils/scrollParent';
import { stackScaleTarget } from '@/src/shared/utils/stackScale';
import { isWebKitPage } from '@/src/shared/utils/perfMode';

gsap.registerPlugin(ScrollTrigger);

/**
 * Shrinks one card of a sticky scroll stack as the next card slides up over
 * it: from full size when its slot's top reaches the middle of the view to
 * `stackScaleTarget` when the slot's bottom does.
 *
 * The page scrolls `<main>`, not the window, so the trigger listens to the
 * element that really scrolls (it used to listen to the window and never
 * moved). Sections above the stack load in after it and push it down, so the
 * trigger measures its start and end again whenever the scrolled content
 * changes size.
 *
 * Off on Safari: a scale written from script makes WebKit redraw the whole
 * card at each new size, and the `will-change` layers stay alive while the
 * stack scrolls. Off with reduced motion. The cards still stack either way.
 */
export function useStackShrink(
  slotRef: RefObject<HTMLElement | null>,
  cardRef: RefObject<HTMLElement | null>,
  index: number,
  total: number,
): void {
  useEffect(() => {
    const slot = slotRef.current;
    const card = cardRef.current;
    if (!slot || !card) return undefined;
    if (isWebKitPage() || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const target = stackScaleTarget(index, total);
    if (target >= 1) return undefined; // the last card is never covered

    const scroller = findScrollParent(slot);
    gsap.set(card, { scale: 1, transformOrigin: 'center top', willChange: 'transform' });
    const trigger = ScrollTrigger.create({
      trigger: slot,
      scroller: scroller ?? undefined,
      start: 'top center',
      end: 'bottom center',
      onUpdate: (self) => gsap.set(card, { scale: 1 + (target - 1) * self.progress }),
    });

    let frame = 0;
    const remeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => trigger.refresh());
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(remeasure);
    if (observer && scroller) Array.from(scroller.children).forEach((child) => observer.observe(child));

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      trigger.kill();
      gsap.set(card, { clearProps: 'transform,willChange' });
    };
  }, [slotRef, cardRef, index, total]);
}
