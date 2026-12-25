import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CouponFieldProps } from './couponFieldProps';

/** The promotion tiers the coupon applies to (none ticked: all). */
const CouponTierField: React.FC<CouponFieldProps & { getTierBadgeColor: (tier: string) => string }> = ({ newCoupon, setNewCoupon, getTierBadgeColor }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {t('admin:promotionCoupons.form.applicableTiers', 'Applicable Promotion Tiers')}
      </label>
      <div className="flex flex-wrap gap-3">
        {['featured', 'highlight', 'premium'].map((tier) => (
          <label key={tier} className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={newCoupon.applicableTiers?.includes(tier)}
              onChange={(e) => {
                if (e.target.checked) {
                  setNewCoupon({
                    ...newCoupon,
                    applicableTiers: [...(newCoupon.applicableTiers || []), tier],
                  });
                } else {
                  setNewCoupon({
                    ...newCoupon,
                    applicableTiers: (newCoupon.applicableTiers || []).filter(
                      (t) => t !== tier
                    ),
                  });
                }
              }}
              className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
            />
            <span
              className={`px-2 py-1 text-xs font-medium rounded ${getTierBadgeColor(tier)}`}
            >
              {tier.charAt(0).toUpperCase() + tier.slice(1)}
            </span>
          </label>
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-1">
        {t('admin:promotionCoupons.form.leaveUncheckedAllTiers', 'Leave all unchecked to apply to all tiers')}
      </p>
    </div>
  );
};

export default CouponTierField;
