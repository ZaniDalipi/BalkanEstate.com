import React from 'react';
import { useTranslation } from 'react-i18next';

/** The coupon code and Apply. */
export const CouponField: React.FC<{ couponCode: string; validatingCoupon: boolean; loadingProducts: boolean; onCouponChange: (value: string) => void; onApply: () => void }> = ({ couponCode, validatingCoupon, loadingProducts, onCouponChange, onApply }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-neutral-700 mb-2">
        {t('agencies:featuredDialog.haveCouponCode', 'Have a coupon code?')}
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          value={couponCode}
          onChange={(e) => onCouponChange(e.target.value)}
          placeholder={t('agencies:payment.enterCoupon', 'Enter coupon code')}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        />
        <button
          onClick={onApply}
          disabled={!couponCode.trim() || validatingCoupon || loadingProducts}
          className="px-6 py-2 bg-green-600 text-white font-semibold rounded-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {validatingCoupon ? t('agencies:featuredDialog.validating', 'Validating...') : t('agencies:payment.apply', 'Apply')}
        </button>
      </div>
    </div>
  );
};
