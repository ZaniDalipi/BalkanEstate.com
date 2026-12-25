import { adBannerKeys } from './adBannerKeys';

// Admin query keys. The shapes are unchanged from the two factories they
// replace (the feature's own and the admin entries of src/shared/query/queryKeys).
export const adminKeys = {
  all: ['admin'] as const,

  // Users
  users: () => [...adminKeys.all, 'users'] as const,
  usersList: (filters?: { page?: number; limit?: number; role?: string; search?: string }) =>
    [...adminKeys.users(), 'list', { filters }] as const,

  // Properties
  properties: () => [...adminKeys.all, 'properties'] as const,
  propertiesList: (filters?: { page?: number; limit?: number; status?: string; type?: string; promoted?: string; search?: string }) =>
    [...adminKeys.properties(), 'list', { filters }] as const,

  // Products/Pricing
  products: () => [...adminKeys.all, 'products'] as const,

  // Promotion Plans
  promotionPlans: () => [...adminKeys.all, 'promotionPlans'] as const,

  // Discount Codes
  discountCodes: () => [...adminKeys.all, 'discountCodes'] as const,

  // Analytics & Activity
  analytics: () => [...adminKeys.all, 'analytics'] as const,
  activityLog: (filters?: { limit?: number; offset?: number; page?: number; category?: string; dateRange?: string }) =>
    [...adminKeys.all, 'activityLog', { filters }] as const,
  /** The activity screen's summary and heatmap per date range. */
  activitySummary: (dateRange: string) => [...adminKeys.analytics(), 'summary', dateRange] as const,
  activityHeatmap: (dateRange: string) => [...adminKeys.analytics(), 'heatmap', dateRange] as const,
  /** The header and dashboard figures (`/admin/stats`). */
  dashboardStats: () => [...adminKeys.all, 'dashboardStats'] as const,
  heatmapData: (days?: number) => [...adminKeys.all, 'heatmap', { days }] as const,
  recentSubscriptions: (limit?: number) => [...adminKeys.all, 'recentSubscriptions', { limit }] as const,

  // Payments
  payments: () => [...adminKeys.all, 'payments'] as const,
  paymentsList: (filters?: { page?: number; limit?: number; status?: string }) =>
    [...adminKeys.payments(), 'list', { filters }] as const,
  paymentStats: () => [...adminKeys.payments(), 'stats'] as const,

  // Inquiries
  inquiries: () => [...adminKeys.all, 'inquiries'] as const,
  /** Every inquiry page, whatever its filters. */
  inquiryLists: () => [...adminKeys.inquiries(), 'list'] as const,
  inquiriesList: (filters?: { page?: number; limit?: number; status?: string; type?: string; search?: string }) =>
    [...adminKeys.inquiryLists(), { filters }] as const,
  inquiryStats: () => [...adminKeys.inquiries(), 'stats'] as const,

  // Agent Requests
  agentRequests: () => [...adminKeys.all, 'agentRequests'] as const,
  agentRequestsList: (filters?: { page?: number; limit?: number; status?: string }) =>
    [...adminKeys.agentRequests(), 'list', { filters }] as const,

  // Agencies
  agencies: () => [...adminKeys.all, 'agencies'] as const,
  agenciesList: (filters?: { page?: number; limit?: number }) =>
    [...adminKeys.agencies(), 'list', { filters }] as const,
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
  /** The newest agents whose licence is not verified yet. */
  pendingLicenses: () => [...adminKeys.all, 'pendingLicenses'] as const,
  /** Luxury villas per approval status. */
  villaApprovals: (status?: string) => [...adminKeys.all, 'villaApprovals', ...(status ? [status] : [])] as const,
  /** The licence verification queue (`/admin/pending-licenses`). */
  licenseQueue: () => [...adminKeys.all, 'licenseQueue'] as const,
  /** The site-wide system settings. */
  systemSettings: () => [...adminKeys.all, 'systemSettings'] as const,
  /** The how-it-works items (videos, guides, FAQs, features). */
  howItWorksContent: () => [...adminKeys.all, 'howItWorksContent'] as const,
  /** The promo slots (ad banners) the admin manages (kept in adBannerKeys, see there). */
  adBanners: adBannerKeys.all,
  /** The business directory table: every page, and one page for a search. */
  businessListings: () => [...adminKeys.all, 'businessListings'] as const,
  businessListingPage: (page: number, search: string) => [...adminKeys.businessListings(), page, search] as const,
  /** The interaction heatmap per date range. */
  heatmap: (dateRange: string) => [...adminKeys.all, 'heatmap', dateRange] as const,
};
