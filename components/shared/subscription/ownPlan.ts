/** Helpers of the subscription page for the plan the person has. */

/** How high a plan stands: 0 free, 1 monthly Pro or Buyer Pro, 2 yearly Pro, 3 Enterprise. */
const LEVELS: Record<string, number> = {
  free: 0,
  buyer_monthly: 1,
  buyer_pro_monthly: 1,
  buyer_pro_yearly: 2,
  seller_pro_monthly: 1,
  pro_monthly: 1,
  seller_pro_yearly: 2,
  pro_yearly: 2,
  seller_enterprise_yearly: 3,
  agency_yearly: 3,
  agency_agent_yearly: 2,
};

/** Plans staff made themselves are placed by the tier they gave them. */
export const planLevel = ({ productId, tier, billingPeriod }: { productId: string; tier?: string; billingPeriod?: string }): number => {
  if (LEVELS[productId] !== undefined) return LEVELS[productId];
  if (tier === 'agency') return 3;
  if (tier === 'pro' || tier === 'buyer') return billingPeriod === 'yearly' ? 2 : 1;
  return 0;
};

export const withOwnPlan = <T extends { productId: string }>(shop: T[], own: T | null): T[] =>
  own && !shop.some((product) => product.productId === own.productId) ? [...shop, own] : shop;
