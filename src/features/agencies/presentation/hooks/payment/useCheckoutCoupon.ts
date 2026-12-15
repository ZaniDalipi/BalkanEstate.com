import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { validateCouponForProduct } from '../../../data/couponApi';
import { errorText } from '../../httpError';

export interface AppliedCoupon {
  code: string;
  /** Percent off. */
  discount: number;
}

/** A coupon for the Enterprise plan: checked against the product, then shown as applied. */
export const useCheckoutCoupon = (productId: string, setError: (message: string) => void) => {
  const { t } = useTranslation(['agencies', 'common']);
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [applying, setApplying] = useState(false);

  const apply = async () => {
    if (!code.trim()) return;
    setApplying(true);
    setError('');
    try {
      const data = await validateCouponForProduct({ code, productId });
      if (data.valid) setApplied({ code, discount: data.discountPercent || data.discountAmount || 0 });
      else setError(data.message || t('payment.invalidCoupon', 'Invalid coupon code'));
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
