/** Query keys of the agents feature. */
export const agentKeys = {
  all: ['agents'] as const,
  detail: (agentId: string) => [...agentKeys.all, 'detail', agentId] as const,
  directory: (search: string) => [...agentKeys.all, 'directory', search] as const,
  /** Every agent (the directory's first page of 100 is a different list). */
  everyone: () => [...agentKeys.all, 'everyone'] as const,
  listings: (sellerId: string) => [...agentKeys.all, 'listings', sellerId] as const,
  colleagues: (agencyId: string) => [...agentKeys.all, 'colleagues', agencyId] as const,
  agency: (agencyId: string) => [...agentKeys.all, 'agency', agencyId] as const,
  saved: (agentId: string) => [...agentKeys.all, 'saved', agentId] as const,
  achievements: (userId: string) => [...agentKeys.all, 'achievements', userId] as const,
  credentials: (userId: string, own: boolean) => [...agentKeys.all, 'credentials', userId, own ? 'own' : 'public'] as const,
};
