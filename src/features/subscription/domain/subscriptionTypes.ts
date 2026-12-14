/** The signed-in user's subscription record, as `/subscriptions/current` returns it. */
export interface SubscriptionData {
  _id: string;
  userId: string;
  store: string;
  productId: string;
  purchaseToken?: string;
  transactionId?: string;
  startDate: string;
  renewalDate: string;
  expirationDate: string;
  status: 'active' | 'expired' | 'trial' | 'grace' | 'canceled' | 'pending_cancellation';
  autoRenewing: boolean;
  price: number;
  currency: string;
  isAcknowledged: boolean;
  willCancelAt?: string;
  canceledAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** A plan as `/products?role=…` returns it. */
export interface ProductData {
  id: string;
  productId: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  billingPeriod: 'monthly' | 'yearly' | 'weekly' | 'quarterly' | 'one_time';
  features: string[];
  targetRole: string;
  displayOrder: number;
  badge?: string;
  badgeColor?: string;
  highlighted: boolean;
  cardStyle?: {
    backgroundColor?: string;
    borderColor?: string;
    textColor?: string;
  };
  // Limit fields for placeholder replacement
  listingsLimit?: number;
  listingsPerMonth?: number; // Monthly listing allowance
  promotionCoupons?: number;
  premiumCoupons?: number;
  highlightedCoupons?: number;
  featuredCoupons?: number;
  agentCoupons?: number;
  teamMembersLimit?: number;
  savedSearchesLimit?: number;
  aiMessagesLimit?: number;
  aiInsightsLimit?: number;
  imageDescriptionLimit?: number;
  durationDays?: number;
}

/** A plan as the subscription tab shows it. */
export interface Plan {
  id: string;
  name: string;
  price: number;
  period: string;
  periodMonths: number;
  features: string[];
  listingLimit: number;
  color: string;
  tier: number;
  badge?: string;
  badgeColor?: string;
  highlighted?: boolean;
  // Dynamic feature limits
  savedSearchesLimit?: number | 'unlimited';
  promotionCouponsMonthly?: number | 'shared';
  aiMessagesLimit?: number | 'unlimited';
  analyticsLevel?: 'basic' | 'advanced' | 'full';
  supportType?: 'email' | 'priority' | 'agency';
}

export interface AgentCouponData {
  code: string;
  status: 'available' | 'used' | 'expired';
  generatedAt: string;
  expiresAt: string;
  usedBy?: { name: string; email: string } | null;
  usedAt?: string;
}

export interface PromotionCouponData {
  monthly: number;
  available: number;
  used: number;
  lastRefresh: string;
}

export interface AgentCoupons {
  coupons: AgentCouponData[];
  available: number;
  used: number;
  canGenerateMore: boolean;
}

/** What the agency owner sees about their team on the subscription tab. */
export interface AgencyTeamData {
  agencyId: string;
  invitationCode: string;
  totalAgents: number;
  maxAgents: number;
  agentCoupons: AgentCoupons | null;
  promotionCoupons: PromotionCouponData | null;
}

/** The answer of `/subscriptions/expiry-check`. */
export interface ExpiryCheckResult {
  hasSubscription: boolean;
  isExpired: boolean;
  isExpiringSoon: boolean;
  hoursUntilExpiry: number;
  expirationDate: string;
  productId: string;
  status: string;
}
