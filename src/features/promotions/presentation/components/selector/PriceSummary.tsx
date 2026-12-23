import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PriceInfo } from '../../../domain/promotionPricing';
import type { PromotionDuration } from '../../../domain/promotionTypes';
import type { ExtensionTierStyle } from './tierStyles';

interface PriceSummaryProps {
  priceInfo: PriceInfo;
  selectedDuration: PromotionDuration;
  isExtension: boolean;
  focusUrgent: boolean;
  extStyle: ExtensionTierStyle;
  useAgencyAllocation: boolean;
  couponValid: boolean;
}

/** Original price, savings and total of the choice. */
const PriceSummary: React.FC<PriceSummaryProps> = ({ priceInfo, selectedDuration, isExtension, focusUrgent, extStyle, useAgencyAllocation, couponValid }) => {
  const { t } = useTranslation(['common']);
  const tone = focusUrgent ? 'bg-red-50 border-red-200' : isExtension ? `${extStyle.lightBg} ${extStyle.border}` : 'bg-neutral-50 border-neutral-300';

  return (
    <div className={`rounded-xl border p-5 mb-6 ${tone}`}>
      <h3 className="text-sm font-semibold text-neutral-800 mb-3 flex items-center gap-2">
        {focusUrgent && <SoftIcon name="flame" className="w-5 h-5" />}
        {isExtension && <SoftIcon name="star" className="w-5 h-5" />}
        {focusUrgent
          ? t('common:promotions.urgentBadgeSummary', 'Urgent Badge Summary')
          : isExtension
            ? t('common:promotions.extensionSummary', 'Extension Summary')
            : t('common:promotions.summary', 'Summary')}
      </h3>
      <div className="space-y-2 text-sm">
        {isExtension && (
          <div className="flex justify-between text-gray-600">
            <span>{t('common:promotions.duration', 'Duration')}:</span>
            <span className="font-semibold">+{selectedDuration} {t('common:promotions.days', 'days')}</span>
          </div>
        )}
        {priceInfo.original !== priceInfo.final && (
          <div className="flex justify-between text-neutral-600">
            <span>{t('common:promotions.originalPrice', 'Original Price')}:</span>
            <span className="line-through">€{priceInfo.original.toFixed(2)}</span>
          </div>
        )}
        {priceInfo.savings > 0 && (
          <div className="flex justify-between text-green-600 font-medium">
            <span>{t('common:promotions.savings', 'Savings')}:</span>
            <span>-€{priceInfo.savings.toFixed(2)}</span>
          </div>
        )}
        <div className={`flex justify-between text-lg font-bold text-neutral-900 pt-3 border-t ${isExtension ? extStyle.border : 'border-neutral-300'}`}>
          <span>{t('common:promotions.total', 'Total')}:</span>
          <span className={isExtension ? extStyle.text : ''}>
            €{priceInfo.final.toFixed(2)}
            {useAgencyAllocation && priceInfo.final === 0 && (
              <span className="text-sm text-green-600 ml-2 font-normal">({t('common:promotions.free', 'Free')})</span>
            )}
            {isExtension && priceInfo.final === 0 && !useAgencyAllocation && couponValid && (
              <span className="text-sm text-green-600 ml-2 font-normal">({t('common:promotions.freeWithCoupon', 'Free with coupon')})</span>
            )}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PriceSummary;
