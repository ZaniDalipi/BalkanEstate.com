import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CouponFieldProps } from './couponFieldProps';

/** The end date (typing one switches to a custom duration) and the minimum purchase. */
const CouponValidityFields: React.FC<CouponFieldProps & { couponDuration: number; setCouponDuration: (days: number) => void }> = ({ newCoupon, setNewCoupon, couponDuration, setCouponDuration }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:promotionCoupons.form.validUntil', 'Valid Until')} <span className="text-red-500">*</span>
        </label>
        <input
          type="datetime-local"
          value={newCoupon.validUntil}
          onChange={(e) => {
            setCouponDuration(0); // Switch to custom when manually editing
            setNewCoupon({ ...newCoupon, validUntil: e.target.value });
          }}
          className={`w-full px-4 py-2 border border-gray-300 rounded-lg ${
            couponDuration !== 0 ? 'bg-gray-50 text-gray-500' : ''
          }`}
          min={new Date().toISOString().slice(0, 16)}
          required
        />
        {couponDuration !== 0 && (
          <p className="text-xs text-purple-600 mt-1">
            {t('admin:promotionCoupons.form.autoCalculated', 'Auto-calculated from duration')}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:promotionCoupons.form.minPurchase', 'Min. Purchase (\u20AC)')}
        </label>
        <input
          type="number"
          value={newCoupon.minimumPurchaseAmount}
          onChange={(e) =>
            setNewCoupon({
              ...newCoupon,
              minimumPurchaseAmount: Number(e.target.value) || 0,
            })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          min="0"
          placeholder={t('admin:promotionCoupons.form.optionalPlaceholder', '0 (optional)')}
        />
      </div>
    </div>
  );
};

export default CouponValidityFields;
