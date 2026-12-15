/**
 * The properties feature's query keys. Every key starts with ['properties'], so
 * `invalidateQueries({ queryKey: propertyKeys.all })` refreshes them all.
 * (The admin, public, per-property and paged My Listings keys are in
 * `src/shared/query/queryKeys.ts`, under the same root.)
 */
export const propertyKeys = {
  all: ['properties'] as const,
  lists: () => [...propertyKeys.all, 'list'] as const,
  list: (filters?: unknown) => [...propertyKeys.lists(), { filters }] as const,
  details: () => [...propertyKeys.all, 'detail'] as const,
  detail: (id: string) => [...propertyKeys.details(), id] as const,
  myListings: () => [...propertyKeys.all, 'my-listings'] as const,
} as const;
