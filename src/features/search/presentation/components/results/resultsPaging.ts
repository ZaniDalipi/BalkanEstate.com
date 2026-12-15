import type React from 'react';

/** How far the results are paged in, and whether they are flying in or refreshing. */
export interface ResultsPaging {
  visibleCount: number;
  loadMoreRef: React.RefObject<HTMLDivElement>;
  isLoadingMore: boolean;
  animateEntrance: boolean;
  /** The 800ms placeholders after a change of filters (the desktop list shows them). */
  isSearchFiltering: boolean;
}
