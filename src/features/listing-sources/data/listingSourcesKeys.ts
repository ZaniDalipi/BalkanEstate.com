/**
 * Query keys of the listing-sources feature (moved from src/shared/query/queryKeys.ts in P3-B7a,
 * same shapes).
 */

/** Imported drafts waiting for review: the queue, its count badge, one draft. */
export const importReviewKeys = {
  all: ['importReview'] as const,
  lists: () => [...importReviewKeys.all, 'list'] as const,
  list: (filters: { status: string; sourceId?: string; page: number }) =>
    [...importReviewKeys.lists(), filters] as const,
  count: () => [...importReviewKeys.all, 'count'] as const,
  sources: () => [...importReviewKeys.all, 'sources'] as const,
  detail: (id: string) => [...importReviewKeys.all, 'detail', id] as const,
};

/** A feed fetch's and an import's progress, polled while the server job runs. */
export const listingFeedKeys = {
  all: ['listingFeeds'] as const,
  terms: () => [...listingFeedKeys.all, 'terms'] as const,
  previewJob: (sourceId: string, jobId: string) => [...listingFeedKeys.all, 'previewJob', sourceId, jobId] as const,
  importJob: (sourceId: string, jobId: string) => [...listingFeedKeys.all, 'importJob', sourceId, jobId] as const,
};
