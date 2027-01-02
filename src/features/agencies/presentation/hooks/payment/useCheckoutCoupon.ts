import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { validateCodeForPlan } from '../../../data/couponApi';
import { percentOff } from '../../../domain/agencyCheckout';
import { errorText } from '../../httpError';

export interface AppliedCoupon {
  code: string;
  /** Percent off, for showing. */
  discount: number;
  /** What the server will charge. */
  finalPrice: number;
}

/** A discount code for the Enterprise plan: the server checks it and says what it will charge. */
export const useCheckoutCoupon = (productId: string, price: number, setError: (message: string) => void) => {
  const { t } = useTranslation(['agencies', 'common']);
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [applying, setApplying] = useState(false);

  const apply = async () => {
    if (!code.trim()) return;
    setApplying(true);
    setError('');
    try {
      const trimmed = code.trim();
      const data = await validateCodeForPlan({ code: trimmed, planId: productId, purchaseAmount: price });
      const finalPrice = data.discount?.finalPrice;
      if (data.valid && typeof finalPrice === 'number') {
        setApplied({ code: trimmed, discount: percentOff(price, finalPrice), finalPrice });
      } else setError(data.message || t('payment.invalidCoupon', 'Invalid coupon code'));
    } catch (err) {
      setError(errorText(err, t('payment.couponError', 'Failed to validate coupon')));
    } finally {
      setApplying(false);
    }
  };

  const remove = () => {
    setApplied(null);
    setCode('');
  };

  return { code, setCode, applied, applying, apply, remove };
};

export type CheckoutCoupon = ReturnType<typeof useCheckoutCoupon>;
