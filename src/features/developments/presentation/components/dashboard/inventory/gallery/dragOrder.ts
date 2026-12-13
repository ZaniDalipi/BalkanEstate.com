/**
 * Pure helpers for putting photos in order by dragging: which slot the
 * pointer is over, and which way an arrow key moves a photo.
 */

export interface SlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The slot whose centre is nearest the point; -1 when there are no slots. */
export const slotAtPoint = (rects: readonly SlotRect[], x: number, y: number): number => {
  let best = -1;
  let bestDistance = Infinity;
  rects.forEach((r, i) => {
    const dx = r.left + r.width / 2 - x;
    const dy = r.top + r.height / 2 - y;
    const d = dx * dx + dy * dy;
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  });
  return best;
};

/** How far an arrow key moves a photo in the grid's reading order: back, forward, or not at all. */
export const arrowStep = (key: string): -1 | 0 | 1 => {
  if (key === 'ArrowLeft' || key === 'ArrowUp') return -1;
  if (key === 'ArrowRight' || key === 'ArrowDown') return 1;
  return 0;
};

/** A press only becomes a drag once the pointer has moved this far (px), so a tap stays a tap. */
export const DRAG_THRESHOLD = 6;

export const movedPastThreshold = (dx: number, dy: number): boolean => dx * dx + dy * dy >= DRAG_THRESHOLD * DRAG_THRESHOLD;
