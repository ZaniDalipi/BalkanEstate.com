/** Which request buying a promotion makes, from the picker's mode and choice. */
import type { PromotionTierType } from './promotionTypes';

/** Why buying cannot start yet, or null. (These texts have always been English.) */
export function purchaseProblem(c: {
  tier: PromotionTierType | null;
  isExtension: boolean;
  focusUrgent: boolean;
  wantsTierUpgrade: boolean;
  urgent: boolean;
}): string | null {
  if (!c.tier && !c.isExtension && !c.focusUrgent) return 'Please select a promotion tier';
  if (c.focusUrgent && !c.wantsTierUpgrade && !c.urgent) return 'Please select at least one option';
  return null;
}

/**
 * Whether to try adding the urgent badge directly first: urgent-badge mode, no
 * upgrade, and a coupon that makes it free. If that does not succeed, buying
 * carries on to the routes below.
 */
export const triesFreeUrgentBadge = (c: {
  focusUrgent: boolean;
  wantsTierUpgrade: boolean;
  urgent: boolean;
  hasProperty: boolean;
  finalPrice: number;
  couponValid: boolean;
}): boolean => c.focusUrgent && !c.wantsTierUpgrade && c.urgent && c.hasProperty && c.finalPrice === 0 && c.couponValid;

export type PurchaseRoute =
  /** Extend the listing's running promotion. */
  | 'extend'
  /** A listing still being created: hand the choice back to its form. */
  | 'handback'
  /** Promote now from the agency allowance. */
  | 'allowance'
  /** Start a checkout, which may come back free. */
  | 'checkout'
  /** Nothing to promote. */
  | 'none';

export function purchaseRoute(c: { isExtension: boolean; hasProperty: boolean; canHandBack: boolean; useAllowance: boolean }): PurchaseRoute {
  if (c.isExtension && c.hasProperty) return 'extend';
  if (c.canHandBack) return 'handback';
  if (!c.hasProperty) return 'none';
  return c.useAllowance ? 'allowance' : 'checkout';
}
