/**
 * Query keys owned by the seller feature. Shapes unchanged from
 * src/shared/query/queryKeys.ts, where they lived before P3-B6e.
 */

/** Unfinished listing drafts, kept on the device (see listingDraftStorage). Used by MyListings. */
export const listingDraftKeys = {
  all: ['listingDrafts'] as const,
  forUser: (userId: string) => [...listingDraftKeys.all, userId] as const,
};

/** Discount game reward eligibility. Used by ListingLimitWarningModal and DiscountGameModal. */
export const gameRewardKeys = {
  all: ['gameRewards'] as const,
  status: () => [...gameRewardKeys.all, 'status'] as const,
};
