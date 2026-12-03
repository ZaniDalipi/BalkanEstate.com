/** Every TanStack Query key of the valuation feature (shapes unchanged). */
export const valuationKeys = {
  all: ['valuations'] as const,
  history: () => [...valuationKeys.all, 'history'] as const,
};
