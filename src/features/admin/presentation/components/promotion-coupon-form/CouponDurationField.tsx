import React from 'react';
import { useTranslation } from 'react-i18next';

/** How long the coupon can be used, as preset durations. */
const CouponDurationField: React.FC<{
  couponDuration: number;
  setCouponDuration: (days: number) => void;
  durationOptions: ReadonlyArray<{ value: number; label: string }>;
}> = ({ couponDuration, setCouponDuration, durationOptions }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {t('admin:promotionCoupons.form.couponDuration', 'Coupon Duration')} <span className="text-red-500">*</span>
      </label>
      <div className="flex flex-wrap gap-2">
        {durationOptions.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setCouponDuration(opt.value)}
            className={`px-3 py-1.5 text-sm rounded-lg border transition-all ${
              couponDuration === opt.value
                ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                : 'bg-white text-gray-700 border-gray-300 hover:border-purple-400 hover:text-purple-600'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-1">
        {t('admin:promotionCoupons.form.couponDurationDesc', 'How long this coupon will be available for use')}
      </p>
    </div>
  );
};

export default CouponDurationField;
