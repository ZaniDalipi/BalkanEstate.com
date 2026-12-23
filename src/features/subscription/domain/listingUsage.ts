import type { ProductValues } from '@/src/shared/utils/featurePlaceholders';

export interface UserListingCounters {
  listingsLimit?: number;
  listingsCreatedThisMonth?: number;
}

export interface ListingUsage {
  limit: number;
  used: number;
  remaining: number;
  percentage: number;
  isOverLimit: boolean;
  barColor: string;
  /** At 80% or more, the seller may ask for more listings. */
  canRequestMore: boolean;
}

/**
 * How many listings the plan allows and how many are used: the user's own limit
 * first, then the product's, then the plan's, then 30. Every plan counts the
 * listings created this month.
 *
 * `listingsPerMonth` is read from the product values, which do not carry it, so
 * the product's `listingsLimit` is what applies (kept as it was).
 */
export function listingUsage(
  counters: UserListingCounters | undefined,
  product: (ProductValues & { listingsPerMonth?: number }) | null,
  planLimit: number,
): ListingUsage {
  const limit = counters?.listingsLimit || product?.listingsPerMonth || product?.listingsLimit || planLimit || 30;
  const used = counters?.listingsCreatedThisMonth || 0;
  const percentage = (used / limit) * 100;
  const isOverLimit = used >= limit;
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    percentage,
    isOverLimit,
    barColor: isOverLimit ? 'bg-red-500' : percentage >= 80 ? 'bg-amber-500' : 'bg-blue-500',
    canRequestMore: percentage >= 80,
  };
}
