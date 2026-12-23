import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** An auto-extend waiting for its payment. */
export const AutoExtendPendingBanner: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const { t } = useTranslation('seller');
  return (
    <div className="bg-primary text-white px-4 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <SoftIcon name="refresh" className="w-6 h-6 flex-shrink-0" />
        <span className="text-sm font-semibold">{t('promotionCard.autoExtendReady', 'Auto-extend ready! Complete payment to extend.')}</span>
      </div>
      <button onClick={onComplete} className="bg-white text-blue-600 text-xs font-bold px-3 py-1.5 rounded-full hover:bg-blue-50 transition-colors shadow-sm">
        {t('promotionCard.completePayment', 'Complete Payment')}
      </button>
    </div>
  );
};

/** Ends within three days. */
export const ExpiringSoonBanner: React.FC<{ daysRemaining: number; onExtend: () => void }> = ({ daysRemaining, onExtend }) => {
  const { t } = useTranslation('seller');
  return (
    <div className="bg-orange-500 text-white px-4 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
        <span className="text-sm font-semibold">
          {daysRemaining === 1
            ? t('promotionCard.expiringIn_one', 'Expiring in {{count}} day!', { count: daysRemaining })
            : t('promotionCard.expiringIn_other', 'Expiring in {{count}} days!', { count: daysRemaining })}
        </span>
      </div>
      <button onClick={onExtend} className="bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-3 py-1 rounded-full transition-colors">
        {t('promotionCard.extendNow', 'Extend Now')}
      </button>
    </div>
  );
};
