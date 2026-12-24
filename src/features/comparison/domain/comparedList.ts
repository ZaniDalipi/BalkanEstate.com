/** The listings picked for comparison: ids in the order they were added. Pure. */

/** At most this many listings are compared side by side. */
export const MAX_COMPARED = 5;

export const isComparisonFull = (ids: readonly string[]): boolean => ids.length >= MAX_COMPARED;

/** Adds a listing unless it is already there or the comparison is full (then the same list). */
export const addCompared = (ids: string[], id: string): string[] =>
  isComparisonFull(ids) || ids.includes(id) ? ids : [...ids, id];

export const removeCompared = (ids: string[], id: string): string[] => ids.filter((x) => x !== id);
