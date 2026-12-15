/** Pure checkout rules: prices, discount codes, product ids and subscription conflicts. */

export type PlanInterval = 'month' | 'year' | 'once';

/** The answer to a discount-code check, as the checkout shows it. */
export interface CodeCheck {
  valid: boolean;
  message?: string;
  discountAmount?: number;
  finalPrice?: number;
}

/** Below a cent the checkout activates the plan for free instead of taking a payment. */
export const isFreeCheckout = (finalPrice: number): boolean => finalPrice === 0 || finalPrice < 0.01;

/** The price to pay and the saving: the plan's own discount first, then a validated code's price. */
export function checkoutPrice(planPrice: number, discountPercent: number, code: CodeCheck | null): { finalPrice: number; savings: number } {
  let finalPrice = planPrice;
  let savings = 0;
  if (discountPercent > 0) {
    finalPrice = planPrice * (1 - discountPercent / 100);
    savings = planPrice - finalPrice;
  }
  if (code?.valid && code.discountAmount !== undefined) {
    finalPrice = code.finalPrice ?? finalPrice;
    savings = planPrice - finalPrice;
  }
  return { finalPrice, savings };
}

/** Strip anything except letters, digits, hyphens and underscores (at most 50 characters). */
export const sanitizeDiscountCode = (code: string): string => code.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 50);

const CODE_FORMAT = /^[A-Za-z0-9_-]{3,50}$/;

/** Why a code cannot be sent for checking (a translation key), or null when it can. */
export function discountCodeProblem(trimmedCode: string, planPrice: number | null | undefined): string | null {
  if (!trimmedCode) return 'payment:checkout.enterDiscountCode';
  if (!CODE_FORMAT.test(trimmedCode)) return 'payment:errors.invalidCodeFormat';
  if (planPrice == null || planPrice < 0) return 'payment:errors.invalidPlanPrice';
  return null;
}

/** Product id from the plan's name and interval, for the tiers whose ids follow the name. */
function tierProductId(planName: string, planInterval: PlanInterval): string | undefined {
  const name = planName.toLowerCase();
  for (const [word, monthly, yearly] of [
    ['buyer', 'buyer_monthly', 'buyer_yearly'],
    ['seller', 'seller_pro_monthly', 'seller_pro_yearly'],
    ['agent', 'agent_pro_monthly', 'agent_pro_yearly'],
  ] as const) {
    if (name.includes(word) && planInterval === 'month') return monthly;
    if (name.includes(word) && planInterval === 'year') return yearly;
  }
  return undefined;
}

/** The plan id a discount code is checked against when the caller gave no product id. */
export function codeCheckPlanId(productId: string | undefined, planName: string, planInterval: PlanInterval): string | undefined {
  if (productId) return productId;
  return tierProductId(planName, planInterval)
    ?? (planName.toLowerCase().includes('enterprise') ? 'seller_enterprise_yearly' : undefined);
}

/** The product id a payment is created for when the caller gave none (must match the server's ids). */
export function paymentProductId(productId: string | undefined, planName: string, planInterval: PlanInterval, now: number): string {
  if (productId) return productId;
  return tierProductId(planName, planInterval)
    ?? (planName.toLowerCase().includes('enterprise') ? `enterprise_tier_${now}` : 'buyer_monthly');
}

export interface SubscriptionHolder {
  subscriptionPlan?: string;
  subscriptionStatus?: string;
}

export interface SubscriptionConflict {
  hasConflict: boolean;
  messageKey: string;
  isUpgrade: boolean;
  isDowngrade: boolean;
  isSamePlan: boolean;
}

const NO_CONFLICT: SubscriptionConflict = { hasConflict: false, messageKey: '', isUpgrade: false, isDowngrade: false, isSamePlan: false };

/** Whether buying this plan clashes with the active one: the same plan, or yearly to monthly of the same tier. */
export function subscriptionConflict(
  user: SubscriptionHolder | null | undefined,
  productId: string | undefined,
  planInterval: PlanInterval,
): SubscriptionConflict {
  if (!user?.subscriptionPlan || user.subscriptionStatus !== 'active') return NO_CONFLICT;
  const currentPlan = user.subscriptionPlan.toLowerCase();
  const targetPlan = (productId || '').toLowerCase();
  if (currentPlan === targetPlan) {
    return { hasConflict: true, messageKey: 'payment:subscription.alreadyActive', isUpgrade: false, isDowngrade: false, isSamePlan: true };
  }
  const currentIsYearly = currentPlan.includes('yearly') || currentPlan.includes('year');
  const targetIsMonthly = planInterval === 'month' || targetPlan.includes('monthly') || targetPlan.includes('month');
  const tier = (plan: string) => plan.replace(/_?(monthly|yearly|month|year)$/i, '');
  if (tier(currentPlan) === tier(targetPlan) && currentIsYearly && targetIsMonthly) {
    return { hasConflict: true, messageKey: 'payment:subscription.cancelYearlyFirst', isUpgrade: false, isDowngrade: true, isSamePlan: false };
  }
  return NO_CONFLICT;
}

/** The translation key for how a plan is billed. */
export const billingKey = (planInterval: PlanInterval): string =>
  planInterval === 'year' ? 'payment:checkout.billedYearly'
    : planInterval === 'month' ? 'payment:checkout.billedMonthly'
      : 'payment:checkout.billedOnce';

/** What a status check answers once the payment has gone through. */
export interface PaymentStatusAnswer {
  success?: boolean;
  paymentStatus?: string;
  isSubscribed?: boolean;
  subscriptionStatus?: string;
  subscription?: { id?: string };
}

export const isPaymentConfirmed = (answer: PaymentStatusAnswer): boolean =>
  Boolean((answer.success && answer.paymentStatus === 'paid') || (answer.isSubscribed && answer.subscriptionStatus === 'active'));
