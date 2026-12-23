/** The promotion picker's state: the choice, its price, and buying it. */
import { useState } from 'react';
import type { PromotionDuration, PromotionTierType } from '../../domain/promotionTypes';
import { basePrice, canUseAllowance, extendedEndDate, finalPrice, hasEnded } from '../../domain/promotionPricing';
import { usePromotionOptions } from './selector/usePromotionOptions';
import { useCouponCheck } from './selector/useCouponCheck';
import { usePromotionPurchase } from './selector/usePromotionPurchase';
import type { PromotionSelectorProps } from './selector/selectorProps';

export function usePromotionSelector(props: PromotionSelectorProps) {
  const {
    isSubmitting: externalSubmitting = false, initialTier, initialDuration = 30, initialCoupon = '',
    isExtension = false, currentTier, currentEndDate, focusUrgent = false, hasUrgentBadge: alreadyHasUrgent = false,
  } = props;
  const { tiersData, agencyAllocation, loading, loadError } = usePromotionOptions();

  const [selectedTier, setSelectedTier] = useState<PromotionTierType | null>(
    isExtension || focusUrgent ? currentTier || null : initialTier || null,
  );
  const [selectedDuration, setSelectedDuration] = useState<PromotionDuration>(initialDuration);
  // In urgent-badge mode the badge starts ticked, unless the listing has it already.
  const [hasUrgentBadge, setHasUrgentBadge] = useState(focusUrgent && !alreadyHasUrgent);
  const [wantsTierUpgrade, setWantsTierUpgrade] = useState(false);
  const [useAgencyAllocation, setUseAgencyAllocation] = useState(false);
  const [couponCode, setCouponCode] = useState(initialCoupon);

  const original = basePrice(tiersData, {
    tier: selectedTier, currentTier, duration: selectedDuration, urgent: hasUrgentBadge, isExtension, focusUrgent, wantsTierUpgrade,
  });
  const { validation: couponValidation, validating: validatingCoupon } = useCouponCheck(couponCode, selectedTier, selectedDuration, original);
  const priceInfo = finalPrice(original, {
    useAllowance: useAgencyAllocation, tier: selectedTier, urgent: hasUrgentBadge,
    urgentPrice: tiersData?.urgentModifier.price || 0, allocation: agencyAllocation, coupon: couponValidation,
  });

  const purchase = usePromotionPurchase(props, {
    tier: selectedTier, duration: selectedDuration, urgent: hasUrgentBadge, wantsTierUpgrade,
    useAllowance: useAgencyAllocation, couponCode, coupon: couponValidation, finalPrice: priceInfo.final,
  });

  return {
    tiersData,
    agencyAllocation,
    loading,
    error: purchase.error ?? loadError,
    successMessage: purchase.successMessage,
    selectedTier,
    selectedDuration,
    hasUrgentBadge,
    wantsTierUpgrade,
    useAgencyAllocation,
    couponCode,
    couponValidation,
    validatingCoupon,
    isPromotionExpired: hasEnded(focusUrgent, currentEndDate),
    isProcessing: purchase.submitting || externalSubmitting,
    setSelectedTier,
    setSelectedDuration,
    setHasUrgentBadge,
    setWantsTierUpgrade,
    setUseAgencyAllocation,
    setCouponCode,
    priceInfo,
    canUseAgencyAllocation: canUseAllowance(isExtension, agencyAllocation, selectedTier),
    handlePurchase: purchase.handlePurchase,
    newEndDate: () => extendedEndDate(currentEndDate, selectedDuration),
  };
}

export type PromotionSelectorState = ReturnType<typeof usePromotionSelector>;
