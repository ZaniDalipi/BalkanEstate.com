/**
 * Query-key factory for the developments feature. Centralised so cache
 * invalidation after a mutation always targets the exact same keys the queries
 * use (see CLAUDE.md → query keys).
 */
export const developmentKeys = {
  all: ['developments'] as const,

  // Public (published) discovery
  public: () => [...developmentKeys.all, 'public'] as const,
  publicList: (filters?: object) =>
    [...developmentKeys.public(), 'list', { filters }] as const,
  /** The residences page: pages of the same list, one under the other. */
  publicPages: (pageSize: number) => [...developmentKeys.public(), 'pages', pageSize] as const,
  publicDetail: (slug: string) => [...developmentKeys.public(), 'detail', slug] as const,
  publicUnits: (slug: string) => [...developmentKeys.publicDetail(slug), 'units'] as const,
  publicUnit: (slug: string, unitId: string) =>
    [...developmentKeys.publicDetail(slug), 'unit', unitId] as const,
  publicScene: (slug: string, targetType: string, targetId: string) =>
    [...developmentKeys.publicDetail(slug), 'scene', targetType, targetId] as const,
  /** Every published view of one target (the explorer's camera perspectives). */
  publicViews: (slug: string, targetType: string, targetId: string) =>
    [...developmentKeys.publicDetail(slug), 'views', targetType, targetId] as const,
  /** The company behind a residence and its other residences. */
  publicByBusiness: (business: string) => [...developmentKeys.public(), 'by-business', business] as const,
  publicDeveloper: (slug: string) => [...developmentKeys.publicDetail(slug), 'developer'] as const,
  /** The residence a marketplace listing belongs to (listing detail page). */
  forListing: (listingId: string) => [...developmentKeys.public(), 'for-listing', listingId] as const,
  /** What a residence costs (pricing page). */
  pricing: () => [...developmentKeys.public(), 'pricing'] as const,
  follow: (slug: string) => [...developmentKeys.publicDetail(slug), 'follow'] as const,

  /** Places near a residence's pin, for the "What's nearby" suggestions (rounded so a nudge reuses the answer). */
  nearbyPlaces: (lat: number, lng: number) => [...developmentKeys.all, 'nearby-places', lat.toFixed(3), lng.toFixed(3)] as const,

  /** The city's average price per m² (city market data), for the "good price for the area" hint. */
  locationPrice: (city?: string, country?: string) => [...developmentKeys.all, 'locationPrice', city, country] as const,

  // Dashboard (authored)
  mine: () => [...developmentKeys.all, 'mine'] as const,
  mineList: (filters?: object) =>
    [...developmentKeys.mine(), 'list', { filters }] as const,
  detail: (id: string) => [...developmentKeys.all, 'detail', id] as const,
  /** Prefix of every inventory query of a development — invalidate this after a unit write. */
  unitsAll: (id: string) => [...developmentKeys.detail(id), 'units'] as const,
  /** Unit counts per building/floor/status (refreshed with every unit write). */
  unitFacets: (id: string) => [...developmentKeys.unitsAll(id), 'facets'] as const,
  units: (id: string, filters?: object) =>
    [...developmentKeys.detail(id), 'units', { filters }] as const,
  structure: (id: string) => [...developmentKeys.detail(id), 'structure'] as const,
  /** Residence Pass state: trial countdown, building limit, prices. */
  billing: (id: string) => [...developmentKeys.detail(id), 'billing'] as const,
  scenes: (id: string) => [...developmentKeys.detail(id), 'scenes'] as const,
  /** Activity tab: audit entries of one development, per action-family filter. */
  audit: (id: string, filter?: string) => [...developmentKeys.detail(id), 'audit', { filter: filter ?? '' }] as const,
  attachableListings: (id: string, q: string) =>
    [...developmentKeys.detail(id), 'attachable-listings', q] as const,

  // Listing-creation suggestions (nearby developments for a point)
  nearby: (params?: object) =>
    [...developmentKeys.all, 'nearby', { params }] as const,
} as const;
