import { UserRole } from '@/src/shared/types';
import { currentSellerPlanLevel, isAgent, productPlanLevel } from './planLevels';
import type { PricingUser, Product, SelectedPlan } from './pricingTypes';

/** A message the page shows instead of the checkout: translation keys plus English defaults. */
export interface PlanNotice {
  type: 'info' | 'warning';
  titleKey: string;
  title: string;
  messageKey: string;
  message: string;
  /** Where to send the user after the notice. */
  goTo?: 'profile' | 'agency';
}

export type PlanChoice =
  | { kind: 'signIn' }
  | { kind: 'notice'; notice: PlanNotice }
  | { kind: 'enterpriseDialog' }
  | { kind: 'checkout'; plan: SelectedPlan };

const notice = (type: PlanNotice['type'], key: string, title: string, messageKey: string, message: string, goTo?: PlanNotice['goTo']): PlanChoice =>
  ({ kind: 'notice', notice: { type, titleKey: `pricing:${key}`, title, messageKey: `pricing:${messageKey}`, message, goTo } });

export const planInterval = (product: Product): 'month' | 'year' => (product.billingPeriod === 'yearly' ? 'year' : 'month');

/**
 * What choosing a subscription plan leads to. The rules in order: sign in first; buyer
 * plans for buyers, seller plans for everyone else; seller plans only move up
 * (monthly → yearly → enterprise); Enterprise needs an agent without an agency and
 * opens the agency dialog; everything else opens the checkout.
 */
export function choosePlan(user: PricingUser | null, product: Product, now: Date): PlanChoice {
  if (!user) return { kind: 'signIn' };

  const isBuyerPlan = product.productId.toLowerCase().includes('buyer');
  if (isBuyerPlan && user.role !== UserRole.BUYER) {
    return notice('info', 'role.buyerPlanOnly', 'Buyer Plan', 'role.buyerPlanOnlyMessage',
      'This plan is for buyers. Please switch to a Buyer account in your profile settings to subscribe.');
  }
  if (!isBuyerPlan && user.role === UserRole.BUYER) {
    return notice('info', 'role.sellerPlanOnly', 'Seller Plan', 'role.sellerPlanOnlyMessage',
      'This plan is for sellers and agents. Please switch to a Private Seller or Agent account in your profile settings to subscribe.');
  }

  const targetLevel = productPlanLevel(product.productId);
  if (targetLevel > 0) {
    const currentLevel = currentSellerPlanLevel(user, now);
    if (currentLevel >= 3) {
      return notice('info', 'upgrade.alreadyEnterprise', 'You Have the Top Plan', 'upgrade.alreadyEnterpriseMessage',
        'You already have the Enterprise plan — the highest tier available. Manage your subscription from your account settings.');
    }
    if (currentLevel >= 2 && targetLevel <= 2) {
      return notice('info', 'upgrade.yearlyActive', 'Yearly Plan Active', 'upgrade.yearlyActiveMessage',
        'You already have a Yearly plan. You can only upgrade to the Enterprise plan.');
    }
    if (currentLevel >= 1 && targetLevel <= 1) {
      return notice('info', 'upgrade.monthlyActive', 'Monthly Plan Active', 'upgrade.monthlyActiveMessage',
        'You already have a Monthly plan. You can upgrade to the Yearly or Enterprise plan.');
    }
  }

  if (product.productId.includes('enterprise')) {
    if (!isAgent(user)) {
      return notice('warning', 'enterprise.agentRequired', 'Agent Status Required', 'enterprise.agentRequiredMessage',
        'Only registered agents can create an agency. Please switch to Agent account type in your profile first.', 'profile');
    }
    if (user.agencyId) {
      return notice('info', 'enterprise.alreadyHaveAgency', 'You Already Have an Agency', 'enterprise.viewYourAgency',
        'You already have an agency. Visit your account to manage it.', 'agency');
    }
    // With or without a running Enterprise subscription, the agency dialog comes next
    // (it fills the agency details, then goes to the payment if one is needed).
    return { kind: 'enterpriseDialog' };
  }

  return { kind: 'checkout', plan: { name: product.name, price: product.price, interval: planInterval(product), productId: product.productId } };
}
