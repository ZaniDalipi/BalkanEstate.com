import type { SubscriptionDetails } from './subscriptionDetails';
import type { Plan } from './subscriptionTypes';

export interface UpgradePrice {
  originalPrice: number;
  discount: number;
  finalPrice: number;
  savings: string;
}

const NONE: UpgradePrice = { originalPrice: 0, discount: 0, finalPrice: 0, savings: '' };

/**
 * The price of switching to another plan: the value left on a paid, running plan
 * is credited, up to half the new plan's price. Free, expired and coupon plans
 * get no credit.
 */
export function upgradePrice(details: SubscriptionDetails | null, plans: Record<string, Plan>, targetKey: string): UpgradePrice {
  if (!details) return NONE;
  const target = plans[targetKey];
  if (!target) return NONE;
  const originalPrice = target.price;
  if (details.currentPlanKey === 'free' || details.isExpired || details.isCoupon) {
    return { originalPrice, discount: 0, finalPrice: originalPrice, savings: '' };
  }
  const discount = Math.min(details.remainingValue, originalPrice * 0.5);
  const finalPrice = Math.max(0, originalPrice - discount);
  const savings = discount > 0 ? `You save €${discount.toFixed(2)} from your current plan!` : '';
  return { originalPrice, discount, finalPrice, savings };
}

/** Product ids kept only as aliases of the canonical ones (buyer_monthly, pro_monthly, pro_yearly, agency_yearly). */
const LEGACY_ALIASES = ['seller_pro_monthly', 'seller_pro_yearly', 'seller_enterprise_yearly', 'buyer_pro_monthly', 'free_tier'];

export interface UpgradeOptionRaw {
  key: string;
  plan: Plan;
  pricing: UpgradePrice;
}

/**
 * The plans this user can move to, cheapest tier first: never free, the agency
 * agent plan or an alias; buyer and enterprise plans only for buyers, enterprise
 * only without an agency; monthly → yearly within a family, the same or a higher
 * tier across families, otherwise a higher tier.
 */
export function upgradeOptions(
  details: SubscriptionDetails | null,
  plans: Record<string, Plan>,
  hasProducts: boolean,
  user: { primaryRole?: string; agencyId?: string } | null | undefined,
): UpgradeOptionRaw[] {
  if (!details || !hasProducts) return [];
  const isBuyerRole = user?.primaryRole === 'buyer';
  const current = details.currentPlanKey;
  return Object.entries(plans)
    .filter(([key, plan]) => {
      if (key === 'free' || key === 'agency_agent_yearly') return false;
      if (LEGACY_ALIASES.includes(key)) return false;
      if (key.startsWith('buyer') && !isBuyerRole) return false;
      if (key === 'agency_yearly' && !isBuyerRole) return false;
      if (key === 'agency_yearly' && user?.agencyId) return false;
      if (key === current) return false;
      if (current === 'seller_pro_monthly' && key === 'seller_pro_yearly') return true;
      if (current === 'buyer_pro_monthly' && key === 'buyer_pro_yearly') return true;
      if (current === 'buyer_monthly' && key === 'buyer_pro_yearly') return true;
      const currentFamily = current.startsWith('buyer') ? 'buyer' : 'seller';
      const targetFamily = key.startsWith('buyer') ? 'buyer' : 'seller';
      if (currentFamily !== targetFamily && plan.tier >= details.currentPlan.tier) return true;
      return plan.tier > details.currentPlan.tier;
    })
    .map(([key, plan]) => ({ key, plan, pricing: upgradePrice(details, plans, key) }))
    .sort((a, b) => a.plan.tier - b.plan.tier);
}
