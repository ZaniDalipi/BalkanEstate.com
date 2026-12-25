import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CouponFieldProps } from './couponFieldProps';

/** The discount type and value (at most 100 for a percentage). */
const CouponDiscountFields: React.FC<CouponFieldProps> = ({ newCoupon, setNewCoupon }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:promotionCoupons.form.discountType', 'Discount Type')}
        </label>
        <select
          value={newCoupon.discountType}
          onChange={(e) =>
            setNewCoupon({ ...newCoupon, discountType: e.target.value as typeof newCoupon.discountType })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="percentage">{t('admin:promotionCoupons.form.percentage', 'Percentage (%)')}</option>
          <option value="fixed">{t('admin:promotionCoupons.form.fixedAmount', 'Fixed Amount (\u20AC)')}</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:promotionCoupons.form.discountValue', 'Discount Value')} <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          value={newCoupon.discountValue}
          onChange={(e) =>
            setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) || 0 })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          min="1"
          max={newCoupon.discountType === 'percentage' ? 100 : undefined}
          required
        />
      </div>
    </div>
  );
};

export default CouponDiscountFields;
