/** Query keys of the rental feature. */
export const rentalKeys = {
  all: ['rental'] as const,
  /** A listing's viewing hours and booked slots. */
  viewingAvailability: (propertyId: string) => [...rentalKeys.all, 'viewingAvailability', propertyId] as const,
};
