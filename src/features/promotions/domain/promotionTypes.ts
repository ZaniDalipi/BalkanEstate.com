/** The promotion shapes the feature works with. Pure types and lists. */
import type { Property, PromotionDuration, PromotionTierType } from '@/src/shared/types';

export type { PromotionDuration, PromotionTierType };

/** The tiers a listing can be promoted to, cheapest first. */
export const PROMOTION_TIERS: readonly PromotionTierType[] = ['featured', 'highlight', 'premium'];
/** The lengths a promotion can run for, in days. */
export const PROMOTION_DURATIONS: readonly PromotionDuration[] = [7, 15, 30, 60, 90];

export type PromotionFilter = 'all' | 'active' | 'expired';

/** The listing a promotion is for, as `GET /promotions` populates it. */
export interface BackendPromotedProperty {
  id?: string;
  _id?: string;
  sellerId?: BackendPromotionSeller | string | null;
  [field: string]: unknown;
}

export interface BackendPromotionSeller {
  id?: string;
  _id?: string;
  role?: string;
  name?: string;
  phone?: string;
  avatarUrl?: string;
  avatarOptions?: unknown;
  gender?: string;
  agencyName?: string;
}

/** One promotion as `GET /promotions` returns it. */
export interface BackendPromotion {
  _id: string;
  propertyId?: BackendPromotedProperty | string | null;
  promotionTier?: string;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
  hasUrgentBadge?: boolean;
  autoExtend?: boolean;
  autoExtendStatus?: string;
  autoExtendCheckoutUrl?: string;
}

export interface PromotionStats {
  active: number;
  expired: number;
  total: number;
  tierCounts: Record<string, number>;
}

/** The owner's promotions: the listings as cards, the promotion of each by listing id, and counts. */
export interface PromotionsOverview {
  promotedProperties: Property[];
  promotions: Record<string, BackendPromotion>;
  stats: PromotionStats;
}
