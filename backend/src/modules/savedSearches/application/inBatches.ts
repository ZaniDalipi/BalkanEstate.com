/** Enough to be quick, few enough to leave the database free for visitors. */
const AT_ONCE = 8;

/** `work` for each item, a few at a time, answers in the same order. */
export async function inBatches<T, R>(items: readonly T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += AT_ONCE) {
    results.push(...(await Promise.all(items.slice(start, start + AT_ONCE).map(work))));
  }
  return results;
}
