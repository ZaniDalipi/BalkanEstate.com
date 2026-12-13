/** Query keys of the listing-events feed (same shape as before the move). */
export const listingEventKeys = {
  all: ['listingEvents'] as const,
  feed: (country: string, limit: number, weekEnd: string) => [...listingEventKeys.all, 'feed', country, limit, weekEnd] as const,
  auctions: (country: string, limit: number, days: number) => [...listingEventKeys.all, 'auctions', country, limit, days] as const,
  nearby: (lat: number, lng: number) => [...listingEventKeys.all, 'nearby', lat, lng] as const,
  approximateLocation: () => [...listingEventKeys.all, 'approximate-location'] as const,
};
