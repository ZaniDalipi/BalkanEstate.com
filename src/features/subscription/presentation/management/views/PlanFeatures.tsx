import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** What the plan includes (listings, searches, coupons, analytics, support, badge), with an upgrade call for free plans. */
const PlanFeatures: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { user, subscriptionDetails, currentProduct, isYearlyPlan, agencyOwnerProductFromDB } = m;
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm">
      <h3 className="text-lg font-bold text-neutral-800 mb-4 flex items-center gap-2">
        <SoftIcon name="sparkles" className="w-6 h-6" />
        {t('management.whatsIncluded.title', { plan: subscriptionDetails.currentPlan.name })}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Listings - from DB product */}
        <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
          <SoftIcon name="home" className="w-9 h-9 flex-shrink-0" />
          <div>
            <p className="font-semibold text-neutral-800">
              {t('management.activeListings', { count: user.subscription?.listingsLimit ?? currentProduct?.listingsLimit ?? subscriptionDetails.currentPlan.listingLimit, defaultValue: '{{count}} Active Listings' })}
            </p>
            <p className="text-sm text-neutral-500">
              {(user.subscription?.tier === 'agency_agent' || user.subscription?.tier === 'agency_owner')
                ? t('management.perMonthPerAgent', 'Per month, per agent')
                : isYearlyPlan ? t('management.perYearLabel', 'Per year') : t('management.perMonthLabel', 'Per month')}
            </p>
            {(user.subscription?.tier === 'agency_agent' || user.subscription?.tier === 'agency_owner') && (
              <p className="text-xs text-neutral-400 mt-0.5">{t('management.agencyPoolDesc', '{{count}} listing pool / year across the agency', { count: agencyOwnerProductFromDB?.listingsLimit ?? 750 })}</p>
            )}
          </div>
        </div>

        {/* Saved Searches - from DB product */}
        <div className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg">
          <SoftIcon name="search" className="w-9 h-9 flex-shrink-0" />
          <div>
            <p className="font-semibold text-neutral-800">
              {(currentProduct?.savedSearchesLimit ?? -1) === -1 || subscriptionDetails.currentPlan.savedSearchesLimit === 'unlimited'
                ? t('management.unlimitedSavedSearches', 'Unlimited Saved Searches')
                : t('management.savedSearchesCount', { count: currentProduct?.savedSearchesLimit ?? subscriptionDetails.currentPlan.savedSearchesLimit ?? 3, defaultValue: '{{count}} Saved Searches' })}
            </p>
            <p className="text-sm text-neutral-500">
              {t('management.whatsIncluded.savedSearchesDesc')}
            </p>
          </div>
        </div>

        {/* Promotion Coupons - from DB product */}
        {(() => {
          const promoCoupons = currentProduct?.promotionCoupons ?? 0;
          const isShared = subscriptionDetails.currentPlan.promotionCouponsMonthly === 'shared';
          const hasPromoCoupons = promoCoupons > 0 || isShared;
          return (
            <div className={`flex items-start gap-3 p-3 ${hasPromoCoupons ? 'bg-amber-50' : 'bg-neutral-50'} rounded-lg`}>
              <SoftIcon name="ticket" className={`w-9 h-9 flex-shrink-0 ${hasPromoCoupons ? '' : 'opacity-50 grayscale'}`} />
              <div>
                <p className={`font-semibold ${hasPromoCoupons ? 'text-neutral-800' : 'text-neutral-400'}`}>
                  {isShared
                    ? t('management.sharedPool', 'Shared Agency Pool')
                    : promoCoupons > 0
                      ? t('management.promotionCouponsCount', { count: promoCoupons, defaultValue: '{{count}} Promotion Coupons/Month' })
                      : t('management.whatsIncluded.noPromotionCoupons')}
                </p>
                <p className="text-sm text-neutral-500">
                  {isShared
                    ? t('management.sharedPoolDesc', 'Use promotion coupons from agency pool')
                    : promoCoupons > 0
                      ? t('management.whatsIncluded.promotionCouponsDesc')
                      : t('management.whatsIncluded.upgradeForPromotion')}
                </p>
              </div>
            </div>
          );
        })()}

        {/* Analytics - from plan */}
        <div className={`flex items-start gap-3 p-3 ${subscriptionDetails.currentPlan.analyticsLevel !== 'basic' ? 'bg-green-50' : 'bg-neutral-50'} rounded-lg`}>
          <SoftIcon name="chart" className={`w-9 h-9 flex-shrink-0 ${subscriptionDetails.currentPlan.analyticsLevel !== 'basic' ? '' : 'opacity-50 grayscale'}`} />
          <div>
            <p className={`font-semibold ${subscriptionDetails.currentPlan.analyticsLevel !== 'basic' ? 'text-neutral-800' : 'text-neutral-400'}`}>
              {subscriptionDetails.currentPlan.analyticsLevel === 'full'
                ? t('management.fullAnalytics', 'Full Analytics')
                : subscriptionDetails.currentPlan.analyticsLevel === 'advanced'
                  ? t('management.whatsIncluded.advancedAnalytics')
                  : t('management.whatsIncluded.basicAnalytics')}
            </p>
            <p className="text-sm text-neutral-500">
              {subscriptionDetails.currentPlan.analyticsLevel !== 'basic'
                ? t('management.whatsIncluded.advancedAnalyticsDesc')
                : t('management.whatsIncluded.basicAnalyticsDesc')}
            </p>
          </div>
        </div>

        {/* Support - from plan */}
        <div className={`flex items-start gap-3 p-3 ${subscriptionDetails.currentPlan.supportType !== 'email' ? 'bg-indigo-50' : 'bg-neutral-50'} rounded-lg`}>
          <SoftIcon name="concierge" className={`w-9 h-9 flex-shrink-0 ${subscriptionDetails.currentPlan.supportType !== 'email' ? '' : 'opacity-50 grayscale'}`} />
          <div>
            <p className={`font-semibold ${subscriptionDetails.currentPlan.supportType !== 'email' ? 'text-neutral-800' : 'text-neutral-400'}`}>
              {subscriptionDetails.currentPlan.supportType === 'agency'
                ? t('management.agencyTeamSupport', 'Agency Team Support')
                : subscriptionDetails.currentPlan.supportType === 'priority'
                  ? t('management.whatsIncluded.prioritySupport')
                  : t('management.whatsIncluded.emailSupport')}
            </p>
            <p className="text-sm text-neutral-500">
              {subscriptionDetails.currentPlan.supportType === 'agency'
                ? t('management.agencyHelpDesc', 'Get help from your agency admin')
                : subscriptionDetails.currentPlan.supportType === 'priority'
                  ? t('management.whatsIncluded.prioritySupportDesc')
                  : t('management.whatsIncluded.emailSupportDesc')}
            </p>
          </div>
        </div>

        {/* Verified Badge - Pro only */}
        <div className={`flex items-start gap-3 p-3 ${subscriptionDetails.currentPlan.tier >= 1 ? 'bg-cyan-50' : 'bg-neutral-50'} rounded-lg`}>
          <SoftIcon name="shield" className={`w-9 h-9 flex-shrink-0 ${subscriptionDetails.currentPlan.tier >= 1 ? '' : 'opacity-50 grayscale'}`} />
          <div>
            <p className={`font-semibold ${subscriptionDetails.currentPlan.tier >= 1 ? 'text-neutral-800' : 'text-neutral-400'}`}>
              {subscriptionDetails.currentPlan.tier >= 1
                ? t('management.whatsIncluded.verifiedBadge')
                : t('management.whatsIncluded.noBadge')}
            </p>
            <p className="text-sm text-neutral-500">
              {subscriptionDetails.currentPlan.tier >= 1
                ? t('management.whatsIncluded.verifiedBadgeDesc')
                : t('management.whatsIncluded.noBadgeDesc')}
            </p>
          </div>
        </div>
      </div>

      {/* Upgrade CTA for free users */}
      {subscriptionDetails.currentPlan.tier === 0 && (
        <div className="mt-6 p-4 bg-gradient-to-r from-primary/10 to-primary-dark/10 rounded-xl border border-primary/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-neutral-800">{t('management.whatsIncluded.wantMoreFeatures')}</p>
              <p className="text-sm text-neutral-600">{t('management.whatsIncluded.upgradeToProDesc')}</p>
            </div>
            <a
              href="/subscribe"
              className="px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors flex items-center gap-2"
            >
              <SoftIcon name="sparkles" className="w-5 h-5" />
              {t('management.upgradeNow')}
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanFeatures;
