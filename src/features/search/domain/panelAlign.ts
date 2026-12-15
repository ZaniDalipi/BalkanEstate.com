/** Room kept between a panel and the window's right edge (where the floating header sits). */
const EDGE_PX = 16;

/**
 * Whether a chip's panel should open leftwards, from the chip's right edge:
 * when, opened rightwards, it would run past the window's right edge.
 */
export function opensLeftward(chip: Pick<DOMRect, 'left' | 'right'>, panelWidth: number, windowWidth: number): boolean {
  const fitsRightward = chip.left + panelWidth <= windowWidth - EDGE_PX;
  const fitsLeftward = chip.right - panelWidth >= 0;
  return !fitsRightward && fitsLeftward;
}
