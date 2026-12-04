import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { CheckoutCoupon } from '../../hooks/payment/useCheckoutCoupon';

/** Typing and applying a coupon, or the applied one with a way to remove it. */
const CheckoutCouponField: React.FC<{ coupon: CheckoutCoupon }> = ({ coupon }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="mt-6">
      <label className="block text-sm font-medium text-neutral-700 mb-2">
        {t('payment.couponCode', 'Have a coupon code?')}
      </label>
      {coupon.applied ? (
        <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl p-3">
          <div className="flex items-center gap-2 text-green-700">
            <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
            <span className="font-medium">{coupon.applied.code}</span>
            <span className="text-sm">(-{coupon.applied.discount}%)</span>
          </div>
          <button
            onClick={coupon.remove}
            className="text-sm text-red-600 hover:text-red-700"
          >
            {t('common:remove', 'Remove')}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={coupon.code}
            onChange={(e) => coupon.setCode(e.target.value.toUpperCase())}
            placeholder={t('payment.enterCoupon', 'Enter coupon code')}
            className="flex-1 min-w-0 px-4 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary"
            onKeyDown={(e) => e.key === 'Enter' && !coupon.applying && coupon.code.trim() && coupon.apply()}
          />
          <button
            onClick={coupon.apply}
            disabled={coupon.applying || !coupon.code.trim()}
            className="flex-shrink-0 px-5 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {coupon.applying ? '...' : t('payment.apply', 'Apply')}
          </button>
        </div>
      )}
    </div>
  );
};

export default CheckoutCouponField;
