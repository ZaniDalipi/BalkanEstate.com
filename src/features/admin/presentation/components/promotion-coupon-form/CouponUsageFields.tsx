import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CouponFieldProps } from './couponFieldProps';

/** The total use limit (empty: unlimited) and the uses per user. */
const CouponUsageFields: React.FC<CouponFieldProps> = ({ newCoupon, setNewCoupon }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:promotionCoupons.form.totalUsageLimit', 'Total Usage Limit')}
        </label>
        <input
          type="number"
          value={newCoupon.maxTotalUses || ''}
          onChange={(e) =>
            setNewCoupon({
              ...newCoupon,
              maxTotalUses: e.target.value ? Number(e.target.value) : 0,
            })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          min="1"
          placeholder={t('admin:promotionCoupons.form.unlimitedPlaceholder', 'Unlimited (optional)')}
        />
        <p className="text-xs text-gray-500 mt-1">{t('admin:promotionCoupons.form.leaveEmptyUnlimited', 'Leave empty for unlimited uses')}</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:promotionCoupons.form.usesPerUser', 'Uses Per User')}
        </label>
        <input
          type="number"
          value={newCoupon.maxUsesPerUser}
          onChange={(e) =>
            setNewCoupon({ ...newCoupon, maxUsesPerUser: Number(e.target.value) || 1 })
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          min="1"
          required
        />
      </div>
    </div>
  );
};

export default CouponUsageFields;
