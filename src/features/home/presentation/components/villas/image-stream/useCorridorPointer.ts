import * as React from "react";
import { TOUCH_SLOP_PX, TOUCH_STICKY_PX } from "../../../../domain/imageCorridor";

/** LOCAL ADDITION: which card is under the pointer or finger, and the one a click will open. */
export function useCorridorPointer(onImageSelect?: (index: number) => void) {
  // LOCAL ADDITION: pointer-driven card picking (see the CSS note in corridorCss).
  const cardEls = React.useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = React.useState<number | null>(null);
  const frame = React.useRef<number | null>(null);

  // Front-most card wins: nearer cards project to a larger rect, and the
  // slight Y-rotation keeps the quad close enough to its bounding box.
  //
  // `slop` widens the search by a few pixels for touch. A finger reports a
  // single point but covers a patch, and the cards are moving while it comes
  // down, so a tap that reads as just outside a card was usually aimed at it.
  // Without this those taps select nothing at all and the corridor simply
  // ignores them, which is worse than picking the neighbour. Only the nearest
  // card within the slop is considered, and only when nothing was hit
  // outright, so a direct hit is never overridden.
  const pickCard = React.useCallback((x: number, y: number, slop = 0) => {
    let best: number | null = null;
    let bestArea = 0;
    let nearest: number | null = null;
    let nearestDist = Infinity;
    cardEls.current.forEach((el, k) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0) return;
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        const area = r.width * r.height;
        if (area > bestArea) { bestArea = area; best = k; }
        return;
      }
      if (slop > 0) {
        const dx = Math.max(r.left - x, 0, x - r.right);
        const dy = Math.max(r.top - y, 0, y - r.bottom);
        const d = Math.hypot(dx, dy);
        if (d <= slop && d < nearestDist) { nearestDist = d; nearest = k; }
      }
    });
    return best ?? nearest;
  }, []);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!onImageSelect) return;
      const { clientX, clientY } = e;
      // A finger that has touched down keeps the card it landed on until it
      // has clearly moved — see TOUCH_STICKY_PX. Without this the natural roll
      // of a fingertip could hand the selection to a neighbouring card in the
      // moments between touching one and the click firing.
      const down = touchDownAt.current;
      if (down && Math.hypot(clientX - down.x, clientY - down.y) < TOUCH_STICKY_PX) return;
      if (frame.current !== null) return; // coalesce to one pick per frame
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const picked = pickCard(clientX, clientY, down ? TOUCH_SLOP_PX : 0);
        pendingPick.current = picked;
        setActive(picked);
      });
    },
    [onImageSelect, pickCard],
  );

  /**
   * LOCAL ADDITION: pick the card under the finger the moment it lands.
   *
   * The cards opt out of hit testing and the container decides which one is
   * under the pointer, driven by `pointermove`. A mouse always moves before it
   * clicks, so that was enough on a desktop — but a finger tapping a card does
   * not necessarily emit `pointermove` at all. `active` stayed null, and the
   * container's click handler, which reads it, returned early: on a phone the
   * cards were completely unclickable. Picking on `pointerdown` as well makes
   * a stationary tap select the card it landed on.
   */
  const touchDownAt = React.useRef<{ x: number; y: number } | null>(null);

  /*
   * LOCAL ADDITION: the card the click is going to open, held in a ref.
   *
   * The click handler used to read `active`, which is React state, and that is
   * a race on touch. The real event order for a tap is
   *
   *   pointerdown → pointerup → pointerout → pointerleave → click
   *
   * so `pointerleave` — which clears the active card, because on a mouse it
   * means the cursor has left the corridor — fires *before* the click. Whether
   * the tap worked came down to whether React had flushed that update yet:
   * batched late it survived, committed first and the click handler saw null
   * and did nothing. That is a tap that silently fails some of the time, which
   * is worse than one that never works, because it looks like a mis-aim.
   *
   * A ref is written and read synchronously, so it cannot be caught out by
   * batching. It is cleared on `pointercancel` — the browser sending that means
   * the gesture became a scroll, and a scroll must not open anything.
   */
  const pendingPick = React.useRef<number | null>(null);

  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!onImageSelect) return;
      const isTouch = e.pointerType !== "mouse";
      touchDownAt.current = isTouch ? { x: e.clientX, y: e.clientY } : null;
      // Slop for a finger, none for a mouse: a cursor is exact, and letting it
      // grab a card it is not over would make the corridor feel sticky.
      const picked = pickCard(e.clientX, e.clientY, isTouch ? TOUCH_SLOP_PX : 0);
      pendingPick.current = picked;
      setActive(picked);
    },
    [onImageSelect, pickCard],
  );

  const releasePointer = React.useCallback(() => {
    touchDownAt.current = null;
  }, []);

  /** The gesture turned into a scroll — nothing should open. */
  const cancelPointer = React.useCallback(() => {
    touchDownAt.current = null;
    pendingPick.current = null;
    setActive(null);
  }, []);

  React.useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  return { active, setActive, cardEls, pendingPick, handlePointerDown, handlePointerMove, releasePointer, cancelPointer };
}
