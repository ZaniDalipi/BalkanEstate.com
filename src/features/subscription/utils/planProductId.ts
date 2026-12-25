export type PlanInterval = 'month' | 'year' | 'once';

/**
 * The product a plan card stands for when it names none. The server decides
 * price and rights from this id, so it must be one that is really sold.
 */
export const planProductId = (planName: string, interval: PlanInterval, productId?: string): string => {
  if (productId) return productId;
  const name = planName.toLowerCase();
  if (name.includes('enterprise') || name.includes('agency')) return 'seller_enterprise_yearly';
  if (name.includes('seller') || name.includes('agent')) return interval === 'year' ? 'seller_pro_yearly' : 'seller_pro_monthly';
  return 'buyer_monthly';
};
