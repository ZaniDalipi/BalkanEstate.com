// Agency Query Keys Factory
// Centralized query key management for agency-related queries

export const agencyKeys = {
  all: ['agencies'] as const,
  lists: () => [...agencyKeys.all, 'list'] as const,
  list: (filters?: any) => [...agencyKeys.lists(), { filters }] as const,
  /** The directory's pages for one request. */
  directory: (request: string) => [...agencyKeys.lists(), 'directory', request] as const,
  featured: () => [...agencyKeys.all, 'featured'] as const,
  details: () => [...agencyKeys.all, 'detail'] as const,
  detail: (id: string) => [...agencyKeys.details(), id] as const,
  /** Pages of an agency's listings, one entry per request. */
  listings: (id: string, request: string) => [...agencyKeys.detail(id), 'listings', request] as const,
  /** What an agency's map draws for one view. */
  map: (id: string, view: { area: object | null; zoom: number }) => [...agencyKeys.detail(id), 'map', view] as const,
  joinRequests: (agencyId: string) => [...agencyKeys.detail(agencyId), 'join-requests'] as const,
} as const;
