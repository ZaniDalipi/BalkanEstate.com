import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** This month's promotion coupons, and emailing them. */
const PromotionCouponsBlock: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { agencyTeamData, sendingPromotionEmail, promotionEmailSent, handleSendPromotionEmail } = m;
  return (
    <div className="mt-4 pt-4 border-t border-neutral-100">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-sm font-medium text-neutral-700">{t('management.promotionCoupons', 'Promotion Coupons')}</p>
          <p className="text-xs text-neutral-500">
            {t('management.promotionAvailable', { available: agencyTeamData.promotionCoupons.available, defaultValue: '{{available}} available' })} • {t('management.promotionUsedMonth', { used: agencyTeamData.promotionCoupons.used, defaultValue: '{{used}} used this month' })}
          </p>
        </div>
        <button
          onClick={handleSendPromotionEmail}
          disabled={sendingPromotionEmail}
          className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary-dark font-medium disabled:opacity-50"
        >
          {sendingPromotionEmail ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {t('management.sending', 'Sending...')}
            </>
          ) : promotionEmailSent ? (
            <>
              <CheckCircleIcon className="w-4 h-4 text-green-500" />
              {t('management.sent', 'Sent!')}
            </>
          ) : (
            <>
              <SoftIcon name="envelope" className="w-5 h-5" />
              {t('management.sendViaEmail', 'Send via Email')}
            </>
          )}
        </button>
      </div>

      {/* Promotion coupons breakdown */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-center">
          <p className="text-lg font-bold text-amber-700">{agencyTeamData.promotionCoupons.monthly}</p>
          <p className="text-xs text-amber-600">{t('management.monthly', 'Monthly')}</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-2.5 text-center">
          <p className="text-lg font-bold text-green-700">{agencyTeamData.promotionCoupons.available}</p>
          <p className="text-xs text-green-600">{t('management.available', 'Available')}</p>
        </div>
        <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 text-center">
          <p className="text-lg font-bold text-neutral-700">{agencyTeamData.promotionCoupons.used}</p>
          <p className="text-xs text-neutral-500">{t('management.usedLabel', 'Used')}</p>
        </div>
      </div>

      <p className="text-xs text-neutral-400 mt-2">
        {t('management.refreshesMonthly', 'Refreshes monthly')} • {t('management.lastRefresh', { date: new Date(agencyTeamData.promotionCoupons.lastRefresh).toLocaleDateString(), defaultValue: 'Last refresh: {{date}}' })}
      </p>
    </div>
  );
};

export default PromotionCouponsBlock;
