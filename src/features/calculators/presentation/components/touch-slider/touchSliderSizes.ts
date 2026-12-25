/** Sizes and timing of the calculators' slider (TouchSlider). */

/** Thumb diameter: fingers get a target that clears the 44px touch guideline. */
export const THUMB_COARSE = 34;
export const THUMB_FINE = 28;
/** Full height of the drag surface — the whole row is grabbable, not just the bar. */
export const ROW_COARSE = 'h-16';
export const ROW_FINE = 'h-12';
/** Visible bar thickness. */
export const BAR_COARSE = 'h-4';
export const BAR_FINE = 'h-3';

/** How long the thumb stays enlarged after release, so the gesture "lands". */
export const REST_DELAY_MS = 700;
/** iOS-ish settle: quick out, soft finish. */
export const SETTLE = 'cubic-bezier(0.22, 1, 0.36, 1)';
