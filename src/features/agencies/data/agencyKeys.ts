import type { AgencyFilters } from '@/src/shared/types';

/**
 * Query keys for agency data. The list/featured/detail/joinRequests shapes are
 * the ones the feature always used; the agency page's own queries sit under its
 * `detail` key, so invalidating an agency refreshes them too.
 */
export const agencyKeys = {
  all: ['agencies'] as const,
  lists: () => [...agencyKeys.all, 'list'] as const,
  list: (filters?: AgencyFilters | Record<string, unknown>) => [...agencyKeys.lists(), { filters }] as const,
  /** The directory's pages for one request. */
  directory: (request: string) => [...agencyKeys.lists(), 'directory', request] as const,
  featured: () => [...agencyKeys.all, 'featured'] as const,
  details: () => [...agencyKeys.all, 'detail'] as const,
  detail: (id: string) => [...agencyKeys.details(), id] as const,
  joinRequests: (agencyId: string) => [...agencyKeys.detail(agencyId), 'join-requests'] as const,
  /** The agency page: the agency with its members, and its listings. */
  page: (agencyId: string) => [...agencyKeys.detail(agencyId), 'page'] as const,
  coupons: (agencyId: string) => [...agencyKeys.detail(agencyId), 'coupons'] as const,
  achievements: (agencyId: string) => [...agencyKeys.detail(agencyId), 'achievements'] as const,
  favourite: (agencyId: string) => [...agencyKeys.detail(agencyId), 'favourite'] as const,
  featuredSubscription: (agencyId: string) => [...agencyKeys.detail(agencyId), 'featured-subscription'] as const,
  /** The signed-in agent's own join requests. */
  myJoinRequests: () => [...agencyKeys.all, 'my-join-requests'] as const,
  /** A city/country looked up for an agency stored without a map position. */
  geocode: (query: string, countryCode?: string) => [...agencyKeys.all, 'geocode', query, countryCode ?? null] as const,
  /** The agency agent plan's monthly listing allowance. */
  agentListingsLimit: () => [...agencyKeys.all, 'agent-listings-limit'] as const,
  /** The agency dashboard's join-request count (its existing key). */
  dashboardJoinRequests: (agencyId: string) => ['agencyJoinRequests', agencyId] as const,
};
