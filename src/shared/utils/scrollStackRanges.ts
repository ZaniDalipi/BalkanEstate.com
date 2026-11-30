/**
 * Where each card of a sticky scroll stack starts and stops shrinking, as
 * offsets into the stack list's `view()` timeline `cover` range, so the
 * shrink can run as a CSS scroll-driven animation instead of a JS scroll
 * listener.
 *
 * `cover` 0 is the moment the list's top edge meets the bottom of the
 * scrollport. A slot whose top sits `top` px into the list reaches the line
 * `fraction` of the way down the scrollport after `viewport * (1 - fraction)
 * + top` px of scrolling; it has finished once its own height has scrolled
 * past that line too. `fraction` 0.5 is GSAP's "top center → bottom center",
 * 0 is framer's "start start → end start".
 *
 * Slots are measured in flow order, not by their rendered position, because
 * a stuck sticky slot reports where it is drawn, not where it sits.
 */
export interface StackRange {
  start: number;
  end: number;
}

export const scrollStackRanges = (
  heights: readonly number[],
  paddingTop: number,
  viewport: number,
  fraction: number,
): StackRange[] => {
  const lead = viewport * (1 - fraction);
  let top = paddingTop;
  return heights.map((height) => {
    const start = Math.round(lead + top);
    top += height;
    return { start, end: Math.round(lead + top) };
  });
};
