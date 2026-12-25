import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** The applied coupon: the original price, the discount and the final price (FREE at zero). */
export const CouponAppliedBox: React.FC<{ originalPrice: number; discountAmount: number; finalPrice: number }> = ({ originalPrice, discountAmount, finalPrice }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
      <div className="flex items-center gap-2 mb-2">
        <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
        <p className="text-sm font-semibold text-green-800">{t('agencies:featuredDialog.couponAppliedSuccess', 'Coupon Applied Successfully!')}</p>
      </div>
      <div className="text-sm text-green-700">
        <p>{t('agencies:featuredDialog.originalPrice', 'Original Price:')} <span className="line-through">€{originalPrice}</span></p>
        <p>{t('agencies:featuredDialog.discount', 'Discount:')} <span className="font-bold">-€{discountAmount}</span></p>
        <p className="text-lg font-bold mt-1">
          {t('agencies:featuredDialog.finalPriceLabel', 'Final Price:')} {finalPrice === 0 ? (
            <span className="text-green-600">{t('common:free', 'FREE')}!</span>
          ) : (
            <span>€{finalPrice}</span>
          )}
        </p>
      </div>
    </div>
  );
};
