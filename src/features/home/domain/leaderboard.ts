/**
 * The podium of a leaderboard: named entries only, highest score first, with
 * an optional tie-break, top three.
 */
export function podium<T extends { name?: string }>(
  entries: readonly T[],
  score: (entry: T) => number,
  tieBreak: (a: T, b: T) => number = () => 0,
): T[] {
  return entries
    .filter((e) => e.name)
    .sort((a, b) => score(b) - score(a) || tieBreak(a, b))
    .slice(0, 3);
}

/** Visual left-to-right order of the desktop podium: 2nd, 1st, 3rd (data indices). */
export const PODIUM_ORDER = [1, 0, 2] as const;
