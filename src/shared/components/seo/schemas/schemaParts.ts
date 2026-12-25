/** A listing date as ISO text; today when the listing has none. */
export const isoDateOrNow = (value?: number | string) =>
  value ? new Date(value).toISOString() : new Date().toISOString();

/** AggregateRating, only when there is a rating and at least one review (stars in search results). */
export function aggregateRating(rating?: number, totalReviews?: number): Record<string, unknown> | undefined {
  if (!(rating && rating > 0 && totalReviews && totalReviews > 0)) return undefined;
  return {
    '@type': 'AggregateRating',
    ratingValue: rating.toFixed(1),
    bestRating: '5',
    worstRating: '1',
    ratingCount: totalReviews,
  };
}

/** A count of listings as the Offer schema.org expects. */
export const listingsOffer = (count: number) => ({
  '@type': 'Offer',
  itemOffered: {
    '@type': 'Service',
    name: `${count} Active Property Listings`,
  },
});
