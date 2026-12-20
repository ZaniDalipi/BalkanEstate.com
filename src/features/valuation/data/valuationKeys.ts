/** Every TanStack Query key of the valuation feature (shapes unchanged). */
export const valuationKeys = {
  all: ['valuations'] as const,
  history: () => [...valuationKeys.all, 'history'] as const,
};

/** Valuation V2 and seller referrals (moved from src/shared/query/queryKeys, same shapes). */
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
