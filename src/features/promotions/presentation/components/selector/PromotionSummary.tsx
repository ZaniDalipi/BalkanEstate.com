import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PriceInfo } from '../../../domain/promotionPricing';
import type { PromotionDuration } from '../../../domain/promotionTypes';
import type { ExtensionTierStyle } from './tierStyles';
import PriceSummary from './PriceSummary';

export interface PromotionSummaryProps {
  priceInfo: PriceInfo;
  selectedDuration: PromotionDuration;
  isExtension: boolean;
  focusUrgent: boolean;
  extStyle: ExtensionTierStyle;
  wantsTierUpgrade: boolean;
  useAgencyAllocation: boolean;
  couponValidation: { isValid: boolean } | null;
  isProcessing: boolean;
  successMessage: string | null;
  hasPendingProperty: boolean;
  onBack?: () => void;
  onSkip: () => void;
  onPurchase: () => void;
}

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

/** The price summary, then back, skip and buy. */
const PromotionSummary: React.FC<PromotionSummaryProps> = (p) => {
  const { t } = useTranslation(['common']);
  const price = p.priceInfo.final.toFixed(2);
  const specialMode = p.isExtension || p.focusUrgent;

  const buyLabel = p.isProcessing ? (
    <span className="flex items-center justify-center gap-2">
      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
      {t('common:promotions.processing', 'Processing...')}
    </span>
  ) : p.successMessage ? (
    <span className="flex items-center justify-center gap-2"><CheckIcon />{t('common:promotions.success', 'Success!')}</span>
  ) : p.focusUrgent ? (
    <span className="flex items-center justify-center gap-2">
      <SoftIcon name="flame" className="w-5 h-5" />
      {p.wantsTierUpgrade
        ? t('common:promotions.upgradeAndAddUrgent', 'Upgrade & Add Urgent - €{{price}}', { price })
        : t('common:promotions.addUrgentBadgePrice', 'Add Urgent Badge - €{{price}}', { price })}
    </span>
  ) : p.isExtension ? (
    <span className="flex items-center justify-center gap-2">
      <SoftIcon name="clock" className="w-5 h-5" />
      {t('common:promotions.extendDays', 'Extend +{{days}} days - €{{price}}', { days: p.selectedDuration, price })}
    </span>
  ) : (
    t('common:promotions.continuePrice', 'Continue - €{{price}}', { price })
  );

  return (
    <>
      <PriceSummary
        priceInfo={p.priceInfo}
        selectedDuration={p.selectedDuration}
        isExtension={p.isExtension}
        focusUrgent={p.focusUrgent}
        extStyle={p.extStyle}
        useAgencyAllocation={p.useAgencyAllocation}
        couponValid={!!p.couponValidation?.isValid}
      />
      <div className="flex gap-3">
        {p.onBack && (
          <button
            onClick={p.onBack}
            disabled={p.isProcessing}
            className="px-6 py-3.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 hover:border-gray-300 transition-colors disabled:opacity-50 shadow-sm"
          >
            ← {t('common:promotions.back', 'Back')}
          </button>
        )}
        <button
          onClick={p.onSkip}
          disabled={p.isProcessing}
          className={`px-6 py-3.5 bg-white border text-gray-700 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 shadow-sm ${
            specialMode ? `${p.extStyle?.border || 'border-gray-200'} hover:bg-gray-50` : 'border-gray-200 hover:bg-gray-50 hover:border-gray-300'
          }`}
        >
          {specialMode
            ? t('common:promotions.cancel', 'Cancel')
            : p.hasPendingProperty
              ? t('common:promotions.postWithoutPromotion', 'Post Without Promotion')
              : t('common:promotions.skipForNow', 'Skip for Now')}
        </button>
        <button
          onClick={p.onPurchase}
          disabled={p.isProcessing || p.successMessage !== null}
          className={`flex-1 px-6 py-3.5 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:scale-[1.01] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md ${
            p.focusUrgent ? 'bg-red-500' : p.isExtension ? `${p.extStyle.headerGradient}` : 'bg-primary'
          }`}
        >
          {buyLabel}
        </button>
      </div>
    </>
  );
};

export default PromotionSummary;
