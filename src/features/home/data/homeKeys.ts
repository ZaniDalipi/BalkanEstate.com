/**
 * Query keys of the home page's own data. Same shapes as before the feature
 * was layered (the admin's score tools invalidate the two leaderboards by them).
 */
export const homeKeys = {
  featuredProperties: () => ['featuredProperties'] as const,
  topAgents: () => ['topAgentsWeek'] as const,
  topAgencies: () => ['topAgenciesMonth'] as const,
  testimonials: () => ['testimonials'] as const,
  platformStats: () => ['platformStats'] as const,
};
