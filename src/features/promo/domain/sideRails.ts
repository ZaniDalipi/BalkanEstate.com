/** Where the side-rail ads fit: which unit, and how tall a section must be. */

const RAIL_HEIGHT = 600;
/** Clear space kept above and below a centred rail, so it never touches the edges. */
const RAIL_MARGIN = 40;
/** Space between a rail and the edge of the section. */
export const RAIL_GAP = 20;

/**
 * The vertical units a rail may use, widest first. A half-page needs an
 * ultra-wide screen; a 1920px monitor (whose content area is ~1840px once the
 * desktop icon rail is subtracted) only has room for a skyscraper. Stepping
 * down rather than giving up is what puts rails on a Full-HD screen without
 * them clipping the section they sit beside.
 */
export const RAIL_UNITS = [
  { format: 'halfpage', width: 300 },
  { format: 'skyscraper', width: 160 },
] as const;

export type RailUnit = (typeof RAIL_UNITS)[number];

/** The widest rail that fits beside the content in the space actually available. */
export const pickRail = (availableWidth: number, contentMaxWidth: number, gap: number = RAIL_GAP): RailUnit | null =>
  RAIL_UNITS.find(u => availableWidth >= contentMaxWidth + 2 * (u.width + gap)) ?? null;

/**
 * A rail is absolutely positioned, so a section shorter than the rail cannot
 * contain it: the rail spills out of its own box and lands on whatever follows
 * — and when a section renders nothing at all (these podium sections return
 * null with no data), two sets of rails end up drawn over each other. Below
 * this height the rails are not shown.
 */
export const MIN_RAIL_SECTION_HEIGHT = RAIL_MARGIN + RAIL_HEIGHT;

/**
 * Width of the column the sections actually centre — 72rem, the max-width the
 * podium sections declare.
 *
 * This used to default to 1280, which is 128px wider than anything on the page.
 * On a 1920px screen (≈1840px of content area once the icon rail is subtracted)
 * that overstatement was the difference between a half-page fitting and not, so
 * rails stepped down to a 160px skyscraper and, taking the creative's shape,
 * came out half the height they should be. 1152 + 2 × (300 + 20) = 1792 fits.
 */
export const DEFAULT_CONTENT_WIDTH = 1152;
