/**
 * Centralized Query Keys for React Query
 *
 * This file defines all query keys used throughout the application.
 * Having centralized keys ensures proper cache invalidation when data changes.
 *
 * Pattern:
 * - Keys are organized by domain (products, users, properties, etc.)
 * - Each domain has sub-keys for different data views
 * - Admin and public views share base keys for cross-invalidation
 */

// ============================================================================
// Products Query Keys
// Used by: PricingPlans, PromotionOfferModal, Admin PricingManager
// ============================================================================

export const productKeys = {
  all: ['products'] as const,

  // Public endpoints (visible products only)
  public: () => [...productKeys.all, 'public'] as const,
  publicByRole: (role?: 'buyer' | 'seller' | 'agent') =>
    [...productKeys.public(), { role }] as const,
  publicProduct: (productId: string) =>
    [...productKeys.public(), productId] as const,

  /** What each plan allows, for texts that name a number. */
  numbers: () => [...productKeys.all, 'numbers'] as const,

  // Admin endpoints (all products including hidden)
  admin: () => [...productKeys.all, 'admin'] as const,
  adminAll: () => [...productKeys.admin(), 'all'] as const,
};

// ============================================================================
// Viewing Query Keys
// Used by: the account's viewings
// ============================================================================

export const viewingKeys = {
  all: ['viewings'] as const,
  mine: () => [...viewingKeys.all, 'mine'] as const,
};

/** Awards and certificates on agency and agent pages. */
export const achievementKeys = {
  all: ['achievements'] as const,
  of: (kind: 'agency' | 'user', id: string) => [...achievementKeys.all, kind, id] as const,
};

// ============================================================================
// Room Styler Query Keys
// Used by: RoomStylerModal usage meter, MyAccountPage AI usage meter
// ============================================================================

export const roomStylerKeys = {
  all: ['roomStyler'] as const,
  usage: () => [...roomStylerKeys.all, 'usage'] as const,
};

// ============================================================================
// Discount Codes Query Keys
// Used by: Admin DiscountCodeManager, Payment validation
// ============================================================================

export const discountKeys = {
  all: ['discounts'] as const,

  // Admin - all discount codes
  admin: () => [...discountKeys.all, 'admin'] as const,
  adminList: () => [...discountKeys.admin(), 'list'] as const,

  // Public - validate specific code
  validate: (code: string) => [...discountKeys.all, 'validate', code] as const,
};

// ============================================================================
// Promotion Coupons Query Keys
// Used by: Admin PromotionCouponManager, listing boost features
// ============================================================================

export const couponKeys = {
  all: ['coupons'] as const,

  admin: () => [...couponKeys.all, 'admin'] as const,
  adminList: () => [...couponKeys.admin(), 'list'] as const,

  // User's available coupons
  userCoupons: (userId?: string) => [...couponKeys.all, 'user', userId] as const,
};

// ============================================================================
// Users Query Keys
// Used by: Admin UserManager, user profile
// ============================================================================

export const userKeys = {
  all: ['users'] as const,

  // Admin - user management
  admin: () => [...userKeys.all, 'admin'] as const,
  adminList: (params?: { page?: number; limit?: number; role?: string; search?: string }) =>
    [...userKeys.admin(), 'list', params] as const,
  adminUser: (userId: string) => [...userKeys.admin(), userId] as const,

  // Current user profile
  current: () => [...userKeys.all, 'current'] as const,
  currentSubscription: () => [...userKeys.current(), 'subscription'] as const,
};

// ============================================================================
// Properties Query Keys
// Used by: Admin PropertyManager, listings, search results
// ============================================================================

export const propertyKeys = {
  all: ['properties'] as const,

  // Admin - all properties
  admin: () => [...propertyKeys.all, 'admin'] as const,
  adminList: (params?: { page?: number; limit?: number; status?: string }) =>
    [...propertyKeys.admin(), 'list', params] as const,
  adminProperty: (propertyId: string) => [...propertyKeys.admin(), propertyId] as const,

  // Public - approved properties
  public: () => [...propertyKeys.all, 'public'] as const,
  publicList: (filters?: Record<string, unknown>) =>
    [...propertyKeys.public(), 'list', filters] as const,
  publicProperty: (propertyId: string) => [...propertyKeys.public(), propertyId] as const,

  // User's own properties
  myListings: () => [...propertyKeys.all, 'my'] as const,
  // Chunked My Listings page (infinite scroll), one cache entry per filter set
  myListingsPagesAll: () => [...propertyKeys.myListings(), 'pages'] as const,
  myListingsPages: (filters: Record<string, unknown>) =>
    [...propertyKeys.myListingsPagesAll(), filters] as const,

  // Price history for a single property
  priceHistory: (propertyId: string) => [...propertyKeys.all, propertyId, 'price-history'] as const,

  // What the homes around a property ask and sold for
  areaPrices: (propertyId: string) => [...propertyKeys.all, propertyId, 'area-prices'] as const,

  // Seasonal air quality at a property's location
  airQuality: (propertyId: string) => [...propertyKeys.all, propertyId, 'air-quality'] as const,

  // Estimated noise and street traffic around a property
  surroundings: (propertyId: string) => [...propertyKeys.all, propertyId, 'surroundings'] as const,

  // Ids of listings whose full text has every requested feature (AI search, amenity filters)
  featureMatches: (request: { features: string[]; flags: string[]; listingType?: string }) =>
    [...propertyKeys.public(), 'feature-matches', request] as const,
};

// ============================================================================
// Analytics Query Keys
// Used by: Admin AnalyticsDashboard
// ============================================================================

export const analyticsKeys = {
  all: ['analytics'] as const,

  admin: () => [...analyticsKeys.all, 'admin'] as const,
  dashboard: () => [...analyticsKeys.admin(), 'dashboard'] as const,
};

// ============================================================================
// Featured Subscriptions Query Keys
// Used by: Admin featured subscription management
// ============================================================================

export const featuredKeys = {
  all: ['featured'] as const,

  admin: () => [...featuredKeys.all, 'admin'] as const,
  adminList: (params?: { status?: string; page?: number; limit?: number }) =>
    [...featuredKeys.admin(), 'list', params] as const,
};

// ============================================================================
// Agency Query Keys
// Used by: Admin AgencyManager, agency pages
// ============================================================================

export const agencyKeys = {
  all: ['agencies'] as const,

  admin: () => [...agencyKeys.all, 'admin'] as const,
  adminList: () => [...agencyKeys.admin(), 'list'] as const,

  public: () => [...agencyKeys.all, 'public'] as const,
  publicAgency: (agencyId: string) => [...agencyKeys.public(), agencyId] as const,
};

// ============================================================================
// Promotion Plans Query Keys
// Used by: Admin PromotionPlansManager, public promotion pages
// ============================================================================

export const promotionPlanKeys = {
  all: ['promotion-plans'] as const,

  // Admin - all plans including inactive
  admin: () => [...promotionPlanKeys.all, 'admin'] as const,
  adminList: () => [...promotionPlanKeys.admin(), 'list'] as const,

  // Public - active and visible plans only
  public: () => [...promotionPlanKeys.all, 'public'] as const,
  publicByCategory: (category?: 'listing' | 'agency') =>
    [...promotionPlanKeys.public(), { category }] as const,
};

// ============================================================================
// Backward Compatibility - Admin Keys Alias
// Used by existing admin hooks
// ============================================================================

export const adminKeys = {
  all: ['admin'] as const,
  /** How many users, listings, agencies and inquiries there are. */
  stats: () => ['admin', 'stats'] as const,
  /** What visitors looked at and used, per time range. */
  heatmap: (range: string) => ['admin', 'heatmap', range] as const,
  /** How many listings a user or an agency has. */
  listingAmount: (of: 'user' | 'agency', id: string) => ['admin', 'listing-amount', of, id] as const,
  products: () => productKeys.adminAll(),
  users: (params?: { page?: number; limit?: number; role?: string; search?: string }) =>
    userKeys.adminList(params),
  discountCodes: () => discountKeys.adminList(),
  analytics: () => analyticsKeys.dashboard(),
  properties: (params?: { page?: number; limit?: number; status?: string }) =>
    propertyKeys.adminList(params),
  coupons: () => couponKeys.adminList(),
  featured: (params?: { status?: string; page?: number; limit?: number }) =>
    featuredKeys.adminList(params),
  promotionPlans: () => promotionPlanKeys.adminList(),
  /** Residences admin: list per filters, and an agency's free residences. */
  residences: (params?: { search?: string; filter?: string; page?: number }) => ['admin', 'residences', params ?? {}] as const,
  residencesAll: () => ['admin', 'residences'] as const,
  /** Unlock codes for Residence Passes and extra buildings (per filters). */
  residenceCodes: (params?: { status?: string; search?: string; page?: number }) => ['admin', 'residence-codes', params ?? {}] as const,
  residenceCodesAll: () => ['admin', 'residence-codes'] as const,
  agencyResidenceAllowance: (agencyId: string) => ['admin', 'agencyResidenceAllowance', agencyId] as const,
  /** Who gets the admin alert emails. */
  alertSettings: () => ['admin', 'alert-settings'] as const,
  /** Whether the site has a super admin yet (for claiming the first one). */
  superAdminStatus: () => ['admin', 'super-admin-status'] as const,
  /** Removed, sold and rented listings (per filters). */
  archivedListings: (params?: { reason?: string; deletedBy?: string; search?: string; page?: number }) =>
    ['admin', 'archived-listings', params ?? {}] as const,
};

// ============================================================================
// Invalidation Helpers
// Helper functions to get all related keys that should be invalidated
// ============================================================================

/**
 * Get all product-related keys that should be invalidated when products change
 */
export function getProductInvalidationKeys() {
  return [
    productKeys.all,      // Invalidates all product caches (admin + public)
    analyticsKeys.all,    // Product changes may affect analytics
  ];
}

/**
 * Get all user-related keys that should be invalidated when users change
 */
export function getUserInvalidationKeys() {
  return [
    userKeys.all,
    analyticsKeys.all,
  ];
}

/**
 * Get all property-related keys that should be invalidated when properties change
 */
export function getPropertyInvalidationKeys() {
  return [
    propertyKeys.all,
    analyticsKeys.all,
  ];
}

// ============================================================================
// Villa Destination Query Keys
// Used by: home-page villa corridor (public), admin VillaDestinationsManager
// ============================================================================

export const villaDestinationKeys = {
  all: ['villaDestinations'] as const,

  /** Public list — active destinations only, drives the home-page corridor. */
  public: () => [...villaDestinationKeys.all, 'public'] as const,

  /** Admin list — includes hidden destinations. */
  admin: () => [...villaDestinationKeys.all, 'admin'] as const,
};

/**
 * Every key touched when a destination changes. The admin list and the public
 * corridor are two views of one collection, so an edit in the admin has to
 * invalidate both — otherwise the home page keeps serving the old list from
 * cache until it happens to go stale.
 */
export function getVillaDestinationInvalidationKeys() {
  return [villaDestinationKeys.all];
}

// ============================================================================
// City Showcase Query Keys
// Used by: home-page elastic gallery (public), admin CityShowcaseManager
// ============================================================================

export const cityShowcaseKeys = {
  all: ['cityShowcase'] as const,

  /** Public list — active panels only, drives the home-page gallery. */
  public: () => [...cityShowcaseKeys.all, 'public'] as const,

  /** Admin list — includes hidden panels. */
  admin: () => [...cityShowcaseKeys.all, 'admin'] as const,
};

/**
 * Every key touched when a city panel changes. The admin table and the public
 * gallery are two views of one collection, so an edit has to invalidate both —
 * otherwise the home page keeps serving the previous panels from cache until
 * that entry happens to go stale.
 */
export function getCityShowcaseInvalidationKeys() {
  return [cityShowcaseKeys.all];
}

/**
 * Admin city-name directory — the picker behind the city-showcase form's
 * city/country fields. Its own root: a new city ensured into it (see
 * `ensureCityInDirectory`) doesn't touch a gallery panel or vice versa.
 */
export const cityDirectoryKeys = {
  all: ['cityDirectory'] as const,
};

/**
 * Admin city photos — one resolved picture per city, drawn from the city
 * itself, the home gallery and the villas corridor (see `cityPhotoService`).
 */
export const cityPhotoKeys = {
  all: ['cityPhotos'] as const,
  admin: () => [...cityPhotoKeys.all, 'admin'] as const,
};

/**
 * City dashboard insights — the quarterly price history and the country's
 * economic indicators (see `useCityInsights`).
 */
export const cityInsightsKeys = {
  all: ['cityInsights'] as const,
  history: (city: string, country: string) => [...cityInsightsKeys.all, 'history', city, country] as const,
  economic: (country: string) => [...cityInsightsKeys.all, 'economic', country] as const,
};

/**
 * Get all discount-related keys that should be invalidated when discounts change
 */
export function getDiscountInvalidationKeys() {
  return [
    discountKeys.all,
    analyticsKeys.all,
  ];
}

/**
 * Get all promotion plan keys that should be invalidated when plans change
 */
export function getPromotionPlanInvalidationKeys() {
  return [
    promotionPlanKeys.all,
    analyticsKeys.all,
  ];
}

// ============================================================================
// Ad Banner Query Keys
// Used by: Public StickyAdBanner, Admin AdBannerManager
// ============================================================================

export const adBannerKeys = {
  all: ['adBanners'] as const,

  // Public endpoints (active banners for a page)
  public: () => [...adBannerKeys.all, 'public'] as const,
  publicByPage: (page: string) => [...adBannerKeys.public(), page] as const,

  // Admin endpoint (all banners)
  admin: () => [...adBannerKeys.all, 'admin'] as const,
};

// ============================================================================
// Imported Listing Review Query Keys
// Used by: ImportReviewQueue, MyAccountPage (pending badge)
// ============================================================================

export const importReviewKeys = {
  all: ['importReview'] as const,
  lists: () => [...importReviewKeys.all, 'list'] as const,
  list: (filters: { status: string; sourceId?: string; page: number }) =>
    [...importReviewKeys.lists(), filters] as const,
  count: () => [...importReviewKeys.all, 'count'] as const,
  sources: () => [...importReviewKeys.all, 'sources'] as const,
  detail: (id: string) => [...importReviewKeys.all, 'detail', id] as const,
};

// ============================================================================
// Unfinished Listing Draft Query Keys (kept on the device, see listingDraftStorage)
// Used by: MyListings (unfinished listing banner)
// ============================================================================

export const listingDraftKeys = {
  all: ['listingDrafts'] as const,
  forUser: (userId: string) => [...listingDraftKeys.all, userId] as const,
};

// ============================================================================
// Terrain Query Keys
// Used by: map terrain (slope) tool — heights grid for a drawn area's box
// ============================================================================

export const terrainKeys = {
  all: ['terrain'] as const,
  grid: (bounds: { south: number; west: number; north: number; east: number }) =>
    [...terrainKeys.all, 'grid', bounds.south, bounds.west, bounds.north, bounds.east] as const,
  satellite: (bounds: { south: number; west: number; north: number; east: number }) =>
    [...terrainKeys.all, 'satellite', bounds.south, bounds.west, bounds.north, bounds.east] as const,
  buildings: (bounds: { south: number; west: number; north: number; east: number }) =>
    [...terrainKeys.all, 'buildings', bounds.south, bounds.west, bounds.north, bounds.east] as const,
};

// ============================================================================
// Listing Feed Query Keys
// Used by: ListingIngestProgressContext (polling a feed fetch's and an import's progress)
// ============================================================================

export const listingFeedKeys = {
  all: ['listingFeeds'] as const,
  terms: () => [...listingFeedKeys.all, 'terms'] as const,
  previewJob: (sourceId: string, jobId: string) => [...listingFeedKeys.all, 'previewJob', sourceId, jobId] as const,
  importJob: (sourceId: string, jobId: string) => [...listingFeedKeys.all, 'importJob', sourceId, jobId] as const,
};

// ============================================================================
// Places of interest on the search map
// Used by: features/map/poi/usePoiTiles
// ============================================================================

export const poiKeys = {
  all: ['pois'] as const,
  tile: (x: number, y: number) => [...poiKeys.all, 'tile', x, y] as const,
};

// ============================================================================
// Open houses (optional, per listing)
// Used by: features/open-houses
// ============================================================================

export const openHouseKeys = {
  all: ['openHouses'] as const,
  property: (propertyId: string) => [...openHouseKeys.all, 'property', propertyId] as const,
  mine: (propertyId?: string) => [...openHouseKeys.all, 'mine', propertyId ?? 'all'] as const,
};

// ============================================================================
// Listing events (open houses & auctions together)
// Used by: features/listing-events (home page feed)
// ============================================================================

export const listingEventKeys = {
  all: ['listingEvents'] as const,
  feed: (country: string, limit: number, weekEnd: string) => [...listingEventKeys.all, 'feed', country, limit, weekEnd] as const,
  auctions: (country: string, limit: number, days: number) => [...listingEventKeys.all, 'auctions', country, limit, days] as const,
  nearby: (lat: number, lng: number) => [...listingEventKeys.all, 'nearby', lat, lng] as const,
  approximateLocation: () => [...listingEventKeys.all, 'approximate-location'] as const,
};

// ============================================================================
// Market Landing Pages Query Keys
// Used by: /property-for-sale and /property-for-rent pages (features/market-pages)
// ============================================================================

export const marketPageKeys = {
  all: ['marketPages'] as const,
  hub: (deal: 'sale' | 'rent') => [...marketPageKeys.all, deal, 'hub'] as const,
  page: (deal: 'sale' | 'rent', country: string, city?: string) =>
    [...marketPageKeys.all, deal, country, city ?? null] as const,
  prices: () => [...marketPageKeys.all, 'prices'] as const,
};

// ============================================================================
// Property Valuation V2 / Seller referrals
// Used by: features/valuation (wizard, result, agents, opportunities, admin)
// ============================================================================

export const valuationV2Keys = {
  all: ['valuationV2'] as const,
  config: () => [...valuationV2Keys.all, 'config'] as const,
  detail: (id: string) => [...valuationV2Keys.all, 'detail', id] as const,
  history: () => [...valuationV2Keys.all, 'history'] as const,
  agents: (id: string, lang: string) => [...valuationV2Keys.all, 'agents', id, lang] as const,
  trend: (id: string) => [...valuationV2Keys.all, 'trend', id] as const,
  myRequests: () => [...valuationV2Keys.all, 'seller-requests'] as const,
};

export const referralKeys = {
  all: ['referrals'] as const,
  agentInbox: () => [...referralKeys.all, 'agent'] as const,
  agency: (agencyId: string) => [...referralKeys.all, 'agency', agencyId] as const,
  participation: () => [...referralKeys.all, 'participation'] as const,
  contributions: () => [...referralKeys.all, 'transactions'] as const,
  admin: (section: string) => [...referralKeys.all, 'admin', section] as const,
};

// ============================================================================
// My plan: listings left, membership of an agency, listings that will be hidden
// Used by: features/my-plan
// ============================================================================

export const myPlanKeys = {
  all: ['myPlan'] as const,
  mine: (userId: string) => [...myPlanKeys.all, userId] as const,
  refund: (userId: string) => [...myPlanKeys.all, 'refund', userId] as const,
};

// What somebody used of each limit, and the requests for more that staff answer
export const usageKeys = {
  all: ['usage'] as const,
  mine: () => [...usageKeys.all, 'mine'] as const,
  requests: (status: string, page: number) => [...usageKeys.all, 'requests', status, page] as const,
};

// Admin: invoices, the codes that start plans, and the company details on them
export const invoiceKeys = {
  all: ['admin', 'invoices'] as const,
  list: (filter: { status?: string; search: string; page: number }) => [...invoiceKeys.all, 'list', filter] as const,
  freeCodes: (page: number) => [...invoiceKeys.all, 'freeCodes', page] as const,
  seller: () => [...invoiceKeys.all, 'seller'] as const,
};

// The plans, seats and shared listings of an agency's team
export const agencyTeamKeys = {
  all: ['agencyTeam'] as const,
  of: (agencyId: string) => [...agencyTeamKeys.all, agencyId] as const,
};
