// Saved Items Query Keys Factory
// Centralized query key management for saved searches and homes

export const savedKeys = {
  all: ['saved'] as const,
  searches: () => [...savedKeys.all, 'searches'] as const,
  /** `ids` of the searches counted, so a new one is counted too. */
  searchCounts: (ids?: readonly string[]) => [...savedKeys.all, 'search-counts', ...(ids ? [[...ids].sort()] : [])] as const,
  searchListings: (id: string) => [...savedKeys.all, 'search-listings', id] as const,
  homes: () => [...savedKeys.all, 'homes'] as const,
  agents: () => [...savedKeys.all, 'agents'] as const,
  agencies: () => [...savedKeys.all, 'agencies'] as const,
} as const;
