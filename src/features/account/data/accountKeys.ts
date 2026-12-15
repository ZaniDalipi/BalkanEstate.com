/** Query keys of My Account. */
export const accountKeys = {
  all: ['account'] as const,
  unreadByTypes: (types: string[]) => [...accountKeys.all, 'unreadByTypes', types.join(',')] as const,
  agentRecord: (userId: string) => [...accountKeys.all, 'agentRecord', userId] as const,
  loginHistory: () => [...accountKeys.all, 'loginHistory'] as const,
  licenseFormatHint: (country: string) => [...accountKeys.all, 'licenseFormatHint', country] as const,
  stats: (userId: string) => [...accountKeys.all, 'stats', userId] as const,
  subscription: (userId: string) => [...accountKeys.all, 'subscription', userId] as const,
  sales: (userId: string) => [...accountKeys.all, 'sales', userId] as const,
};
