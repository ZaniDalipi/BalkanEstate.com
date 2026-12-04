/** Query keys of the listing-events feed (same shape as before the move). */
export const listingEventKeys = {
  all: ['listingEvents'] as const,
  feed: (country: string, limit: number, weekEnd: string) => [...listingEventKeys.all, 'feed', country, limit, weekEnd] as const,
};
