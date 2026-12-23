/** Where in-feed ads go in a results list. */

/** How many listing cards go between one in-feed ad and the next. */
export const DEFAULT_EVERY = 6;
/**
 * Most in-feed ads on one screenful of results. Results lists are infinite, so
 * without a cap a long scroll would turn into more ad than listing — which
 * reads as spam and is the sort of thing AdSense penalises.
 */
export const DEFAULT_MAX = 3;

/**
 * The first `index` an in-feed slot may use.
 *
 * Index 0 of the `in-content` placement belongs to the banner at the top of the
 * page, so in-feed slots start at 1. That also means they only show a booked
 * banner once the admin has more than one for the page; otherwise they fall
 * through to AdSense, which is the point of them.
 */
export const FIRST_IN_FEED_INDEX = 1;

/**
 * The card positions (0-based) after which an ad goes: every `every` cards,
 * at most `max`, never after the last card, and none at all for a list that
 * fits on one screen.
 */
export function inFeedBreaks(count: number, every: number = DEFAULT_EVERY, max: number = DEFAULT_MAX): number[] {
  if (count <= every) return [];
  const breaks: number[] = [];
  for (let i = every - 1; i < count - 1 && breaks.length < max; i += every) breaks.push(i);
  return breaks;
}
