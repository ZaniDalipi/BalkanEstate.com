/**
 * Paging the listings of an agency or agent. Some carry hundreds, each card
 * with its own photo gallery: pages keep the card count bounded and tell a
 * visitor where they are.
 */

/** Total pages needed for `total` items — always at least one, so an empty
 *  list is page 1 of 1 rather than page 1 of 0. */
export const pageCount = (total: number, perPage: number): number =>
  Math.max(1, Math.ceil(Math.max(0, total) / perPage));

/**
 * The slice of `items` on `page`, clamped into range: a link to page 9 of a
 * list that has shrunk to two pages shows the last one, not nothing.
 */
export const pageSlice = <T,>(items: readonly T[], page: number, perPage: number) => {
  const totalPages = pageCount(items.length, perPage);
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const firstIndex = (current - 1) * perPage;

  return { page: current, totalPages, firstIndex, items: items.slice(firstIndex, firstIndex + perPage) };
};

/**
 * Page numbers for the pager, windowed around the current page so a long list
 * doesn't print forty buttons. `null` marks a gap, drawn as an ellipsis. The
 * first and last pages are always offered.
 */
export const pageWindow = (current: number, total: number): (number | null)[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const around = [current - 1, current, current + 1].filter((n) => n > 1 && n < total);
  const pages = [1, ...around, total];

  return pages.flatMap((page, i) => (i > 0 && page - pages[i - 1] > 1 ? [null, page] : [page]));
};
