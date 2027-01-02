/** Where a panel goes next to its field: under it, or above it when there is more room, and never off the screen. */
export interface PopoverPlace { left: number; top: number; width: number }

interface Size { width: number; height: number }
const EDGE = 8;
const GAP = 4;

export function placePopover(field: { left: number; top: number; bottom: number }, panel: Size, screen: Size): PopoverPlace {
  const width = Math.min(panel.width, screen.width - 2 * EDGE);
  const left = Math.max(EDGE, Math.min(field.left, screen.width - EDGE - width));
  const below = field.bottom + GAP;
  const above = field.top - GAP - panel.height;
  const fitsBelow = below + panel.height <= screen.height - EDGE;
  if (fitsBelow) return { left, top: below, width };
  if (above >= EDGE) return { left, top: above, width };
  return { left, top: Math.max(EDGE, screen.height - EDGE - panel.height), width };
}
