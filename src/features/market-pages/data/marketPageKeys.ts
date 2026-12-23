/** Query keys of the market landing pages (same shapes as before the move). */
import type { MarketDeal } from '../domain/marketTypes';

export const marketPageKeys = {
  all: ['marketPages'] as const,
  hub: (deal: MarketDeal) => [...marketPageKeys.all, deal, 'hub'] as const,
  page: (deal: MarketDeal, country: string, city?: string) =>
    [...marketPageKeys.all, deal, country, city ?? null] as const,
  prices: () => [...marketPageKeys.all, 'prices'] as const,
};
