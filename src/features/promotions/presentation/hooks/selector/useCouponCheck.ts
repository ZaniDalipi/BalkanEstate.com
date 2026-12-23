/**
 * Checks the typed coupon half a second after the code, tier or length last
 * changed, against the price at that moment.
 */
import { useEffect, useRef, useState } from 'react';
import type { CouponValidationResult } from '@/src/shared/types';
import { validateCoupon } from '../../../data/promotionApi';
import type { PromotionDuration, PromotionTierType } from '../../../domain/promotionTypes';

const DEBOUNCE_MS = 500;

export function useCouponCheck(code: string, tier: PromotionTierType | null, duration: PromotionDuration, price: number) {
  const [validation, setValidation] = useState<CouponValidationResult | null>(null);
  const [validating, setValidating] = useState(false);
  // The price is read when the check runs; changing it alone does not re-check.
  const priceRef = useRef(price);
  priceRef.current = price;

  useEffect(() => {
    let live = true;
    const check = async () => {
      if (!code || !tier) {
        setValidation(null);
        setValidating(false);
        return;
      }
      setValidating(true);
      const result = await validateCoupon(code, tier, priceRef.current, duration);
      if (!live) return;
      setValidation(result);
      setValidating(false);
    };
    const timer = setTimeout(check, DEBOUNCE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [code, tier, duration]);

  return { validation, validating };
}
