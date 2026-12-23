/**
 * Buying the chosen promotion: the free urgent badge first when a coupon covers
 * it, then extension, hand-back to the new-listing form, agency allowance or
 * checkout. Success shows a message and calls back after a moment.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addUrgentBadge, createPromotionCheckout, extendPromotion, purchasePromotion } from '../../../data/promotionApi';
import { purchaseProblem, purchaseRoute, triesFreeUrgentBadge } from '../../../domain/purchaseRoute';
import type { PromotionDuration, PromotionTierType } from '../../../domain/promotionTypes';
import type { CouponValidationResult } from '@/src/shared/types';
import { goToPayment } from '../../dom/goToPayment';
import type { PromotionSelectorProps } from './selectorProps';

const SUCCESS_DELAY_MS = 1500;

export interface PurchaseChoice {
  tier: PromotionTierType | null;
  duration: PromotionDuration;
  urgent: boolean;
  wantsTierUpgrade: boolean;
  useAllowance: boolean;
  couponCode: string;
  coupon: CouponValidationResult | null;
  finalPrice: number;
}

export function usePromotionPurchase(props: PromotionSelectorProps, choice: PurchaseChoice) {
  const { t } = useTranslation(['payment']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const { propertyId, pendingPropertyData, onSuccess, onPaymentSuccess, isExtension = false, focusUrgent = false, promotionId } = props;
  const coupon = choice.couponCode || undefined;

  const succeed = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => onSuccess?.(), SUCCESS_DELAY_MS);
  };
  const pay = (url: string | undefined, noUrlMessage: string) => {
    if (!url) return setError(noUrlMessage);
    if (!goToPayment(url)) {
      setError(t('payment:errors.redirectBlocked', 'Payment redirect was blocked for security reasons. Please try again.'));
    }
  };

  /** Returns true when the urgent badge was added for free. */
  const freeUrgentBadge = async (): Promise<boolean> => {
    try {
      const result = await addUrgentBadge(promotionId || '', coupon);
      if (result.isFree || result.success) {
        succeed('Urgent badge added successfully!');
        return true;
      }
    } catch {
      // Carry on to the checkout below.
      setError(null);
      setSuccessMessage(null);
    }
    return false;
  };

  const run = async () => {
    if (
      triesFreeUrgentBadge({
        focusUrgent, wantsTierUpgrade: choice.wantsTierUpgrade, urgent: choice.urgent, hasProperty: !!propertyId,
        finalPrice: choice.finalPrice, couponValid: !!choice.coupon?.isValid,
      }) && (await freeUrgentBadge())
    ) return;

    const route = purchaseRoute({ isExtension, hasProperty: !!propertyId, canHandBack: !!pendingPropertyData && !!onPaymentSuccess, useAllowance: choice.useAllowance });
    if (route === 'extend') {
      const result = await extendPromotion({ propertyId, duration: choice.duration, couponCode: coupon });
      if (result.isFree) return succeed(`Promotion extended successfully! New end date: ${new Date(result.newEndDate!).toLocaleDateString()}`);
      return pay(result.url, 'Failed to create extension payment session. Please try again.');
    }
    if (route === 'handback') {
      onPaymentSuccess!({ tier: choice.tier!, duration: choice.duration, hasUrgent: choice.urgent, couponCode: coupon });
      return;
    }
    if (route === 'none') return;
    const order = { propertyId: propertyId!, promotionTier: choice.tier!, duration: choice.duration, hasUrgentBadge: choice.urgent };
    if (route === 'allowance') {
      const result = await purchasePromotion({ ...order, useAgencyAllocation: true, couponCode: coupon });
      // The agency page updates its coupon counters from this.
      if (result?.promotionCoupons) {
        window.dispatchEvent(new CustomEvent('agency-coupon-used', { detail: { promotionCoupons: result.promotionCoupons } }));
      }
      return succeed('Promotion activated successfully!');
    }
    const result = await createPromotionCheckout({ ...order, couponCode: coupon });
    if (result.isFree) return succeed('Promotion activated (free with coupon)!');
    return pay(result.url, 'Failed to create payment session. Please try again.');
  };

  const handlePurchase = async () => {
    const problem = purchaseProblem({ tier: choice.tier, isExtension, focusUrgent, wantsTierUpgrade: choice.wantsTierUpgrade, urgent: choice.urgent });
    if (problem) return setError(problem);
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await run();
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Failed to process request');
    } finally {
      setSubmitting(false);
    }
  };

  return { handlePurchase, submitting, error, successMessage };
}
