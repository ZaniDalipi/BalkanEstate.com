import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, XCircleIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { replacePlaceholders } from '@/src/shared/utils/featurePlaceholders';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** The current plan: name, status, price, days left, dates, auto-renew and its features. */
const PlanCard: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscription, subscriptionDetails, currentProduct, isPendingCancellation, formatDate, getStatusColor, getStatusLabel } = m;
  return (
    <div className="rounded-2xl p-6 text-white shadow-xl relative overflow-hidden" style={{ background: subscriptionDetails.currentPlan.color }}>
      {/* Coupon Badge - positioned to not overlap with content */}
      {subscriptionDetails.isCoupon && (
        <div className="absolute top-0 left-0 right-0 flex justify-center -mt-0">
          <div className="flex items-center gap-1.5 px-4 py-1.5 bg-yellow-400 text-yellow-900 rounded-b-lg shadow-md">
            <SoftIcon name="ticket" className="w-5 h-5" />
            <span className="text-xs font-bold">{t('management.couponApplied', 'COUPON APPLIED')}</span>
          </div>
        </div>
      )}

      <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${subscriptionDetails.isCoupon ? 'mt-4' : ''}`}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-1.5 bg-white/95 rounded-lg flex-shrink-0">
              <SoftIcon name="chart" className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-2xl font-bold truncate">{subscriptionDetails.currentPlan.name}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(subscription.status)}`}>
                  {getStatusLabel(subscription.status)}
                </span>
                {subscriptionDetails.isCoupon && (
                  <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                    {t('management.freeTrial', 'FREE TRIAL')}
                  </span>
                )}
                {isPendingCancellation && (
                  <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                    {t('management.endsOn', { date: formatDate(subscriptionDetails.expirationDate), defaultValue: 'Ends {{date}}' })}
                  </span>
                )}
              </div>
            </div>
          </div>
          <p className="text-white/80 text-sm">
            {subscriptionDetails.isCoupon ? (
              t('management.freeDescription', 'Free coupon subscription')
            ) : subscriptionDetails.currentPlan.price > 0 ? (
              `€${subscriptionDetails.price}/${subscriptionDetails.currentPlan.period}`
            ) : (
              t('management.freeForever', 'Free forever')
            )}
          </p>
        </div>

        {/* Days remaining progress */}
        <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4 min-w-[200px] md:min-w-[220px] flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/80">{t('management.timeRemaining', 'Time Remaining')}</span>
            <span className="text-2xl font-bold">{subscriptionDetails.daysRemaining}</span>
          </div>
          <div className="text-xs text-white/70 text-right mb-2">
            {subscriptionDetails.daysRemaining === 1 ? t('management.dayLeft', 'day left') : t('management.daysLeft', 'days left')}
          </div>
          <div className="w-full bg-white/30 rounded-full h-3 overflow-hidden">
            <div
              className="bg-white h-full rounded-full transition-all duration-500 relative"
              style={{ width: `${100 - subscriptionDetails.progressPercent}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
            </div>
          </div>
          <div className="flex justify-between text-xs text-white/70 mt-2">
            <span>{subscriptionDetails.daysUsed} {t('management.used', 'used')}</span>
            <span>{subscriptionDetails.totalDays} {t('management.total', 'total')}</span>
          </div>
        </div>
      </div>

      {/* Subscription dates */}
      <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
        <div>
          <span className="text-white/70">{t('management.started', 'Started')}</span>
          <p className="font-semibold">{formatDate(subscriptionDetails.startDate)}</p>
        </div>
        <div>
          <span className="text-white/70">{t('management.expires', 'Expires')}</span>
          <p className="font-semibold">{formatDate(subscriptionDetails.expirationDate)}</p>
        </div>
        <div>
          <span className="text-white/70">{t('management.autoRenew', 'Auto-Renew')}</span>
          <p className="font-semibold flex items-center gap-1">
            {subscriptionDetails.autoRenewing ? (
              <>
                <CheckCircleIcon className="w-4 h-4 text-green-300" />
                <span>{t('management.enabled', 'Enabled')}</span>
              </>
            ) : (
              <>
                <XCircleIcon className="w-4 h-4 text-red-300" />
                <span>{t('management.disabled', 'Disabled')}</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Plan features */}
      <div className="mt-4 pt-4 border-t border-white/20">
        <p className="text-sm text-white/70 mb-2">{t('management.planIncludes', 'Your plan includes:')}</p>
        <div className="flex flex-wrap gap-2">
          {subscriptionDetails.currentPlan.features.map((feature, idx) => (
            <span key={idx} className="inline-flex items-center gap-1 px-2 py-1 bg-white/20 rounded-full text-xs">
              <CheckCircleIcon className="w-3 h-3" />
              {currentProduct ? replacePlaceholders(feature, currentProduct) : feature}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlanCard;
