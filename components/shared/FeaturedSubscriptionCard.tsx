import React, { useEffect, useState } from 'react';
import { getFeaturedSubscription } from '../../services/apiService';
import { SoftIcon } from '@/src/shared/illustrations';
import { API_URL } from '../../src/infrastructure/api/config';
import { useTranslation } from 'react-i18next';

// Add shimmer animation styles
const shimmerStyles = `
  @keyframes shimmer {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(100%);
    }
  }
  .animate-shimmer {
    animation: shimmer 2s infinite;
  }
`;

interface FeaturedSubscriptionCardProps {
  agencyId: string;
  onUpgrade?: () => void;
}

const FeaturedSubscriptionCard: React.FC<FeaturedSubscriptionCardProps> = React.memo(({
  agencyId,
  onUpgrade,
}) => {
  const { t } = useTranslation(['agencies', 'common']);
  const [subscription, setSubscription] = useState<any>(null);
  const [agencyStatus, setAgencyStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingPrice, setStartingPrice] = useState<number | null>(null);

  useEffect(() => {
    // Use AbortController to cancel requests if component unmounts
    const abortController = new AbortController();

    fetchSubscription();
    fetchStartingPrice();

    return () => {
      abortController.abort();
    };
  }, [agencyId]);

  const fetchSubscription = async () => {
    try {
      setLoading(true);
      const response = await getFeaturedSubscription(agencyId);
      setSubscription(response.subscription);
      setAgencyStatus(response.agency);
    } catch (err: any) {
      if (err.response?.status !== 404) {
        setError(err.message || 'Failed to load subscription');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchStartingPrice = async () => {
    try {
      const response = await fetch(`${API_URL}/products`, { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        const cheapestProduct = (data.products || []).find(
          (p: any) => p.productId === 'featured_agency_7days'
        );
        if (cheapestProduct?.price) {
          setStartingPrice(cheapestProduct.price);
        }
      }
    } catch (err) {
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'trial':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'expired':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'canceled':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
      case 'trial':
        return <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />;
      case 'expired':
      case 'canceled':
        return <SoftIcon name="xmark" className="w-5 h-5 flex-shrink-0" />;
      default:
        return <SoftIcon name="clock" className="w-5 h-5 flex-shrink-0" />;
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const daysRemaining = subscription
    ? Math.ceil(
        (new Date(subscription.currentPeriodEnd).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;

  // Calculate total days in subscription period for progress bar
  const totalDays = subscription
    ? Math.ceil(
        (new Date(subscription.currentPeriodEnd).getTime() - new Date(subscription.startDate).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;

  // Calculate progress percentage (100% at start, 0% at end)
  const progressPercentage = totalDays > 0 ? Math.max(0, Math.min(100, (daysRemaining / totalDays) * 100)) : 0;

  // Get color based on days remaining
  const getProgressColor = () => {
    if (daysRemaining > 7) return 'from-green-500 to-green-600';
    if (daysRemaining > 3) return 'from-yellow-500 to-amber-600';
    return 'from-red-500 to-red-600';
  };

  if (loading) {
    return (
      <>
        <style>{shimmerStyles}</style>
        <div className="bg-white rounded-xl shadow-md p-6 animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
        </div>
      </>
    );
  }

  if (!subscription) {
    // Check if agency is featured without an active subscription (legacy or direct database update)
    if (agencyStatus?.isFeatured && agencyStatus?.daysRemaining > 0) {
      return (
        <>
          <style>{shimmerStyles}</style>
          <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl shadow-md p-6 border-2 border-purple-200">
            <div className="flex items-start gap-4">
              <SoftIcon name="sparkles" className="w-12 h-12 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-lg font-bold text-neutral-800 mb-2">
                  {t('agencies:featured.subscription.currentlyFeatured', 'Agency Currently Featured')}
                </h3>
                <p className="text-sm text-neutral-600 mb-3">
                  {t('agencies:featured.subscription.receivingVisibility', 'Your agency is currently featured and receiving enhanced visibility.')}
                </p>
                <div className="bg-white border border-purple-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-neutral-700">{t('agencies:featured.subscription.timeRemaining', 'Time Remaining')}</span>
                    <span className={`text-lg font-bold ${
                      agencyStatus.daysRemaining <= 3 ? 'text-red-600 animate-pulse' :
                      agencyStatus.daysRemaining <= 7 ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {agencyStatus.daysRemaining} {agencyStatus.daysRemaining === 1 ? t('common:day', 'day') : t('common:days', 'days')}
                    </span>
                  </div>
                  {agencyStatus.featuredEndDate && (
                    <p className="text-xs text-neutral-500">
                      {t('agencies:featured.subscription.expires', 'Expires:')} {formatDate(agencyStatus.featuredEndDate)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      );
    }

    // No subscription and not featured - show upgrade option
    return (
      <>
        <style>{shimmerStyles}</style>
        <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl shadow-md p-6 border-2 border-dashed border-purple-300">
        <div className="flex items-start gap-4">
          <SoftIcon name="sparkles" className="w-12 h-12 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-lg font-bold text-neutral-800 mb-2">
              {t('agencies:featured.subscription.featureYourAgency', 'Feature Your Agency')}
            </h3>
            <p className="text-sm text-neutral-600 mb-4">
              {t('agencies:featured.subscription.getVisibility', 'Get more visibility with a featured listing. Your agency will appear at the top of search results and in the featured agencies carousel.')}
            </p>
            <button
              onClick={onUpgrade}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-primary text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-300"
            >
              {startingPrice ? t('agencies:featured.subscription.getFeaturedFrom', 'Get Featured from €{{price}}/week', { price: startingPrice }) : t('agencies:featured.subscription.getFeaturedNow', 'Get Featured Now')}
            </button>
          </div>
        </div>
      </div>
      </>
    );
  }

  const isActive = subscription.status === 'active' || subscription.status === 'trial';

  return (
    <>
      <style>{shimmerStyles}</style>
      <div
        className={`rounded-xl shadow-md p-6 border-2 ${
          isActive
            ? 'bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200'
            : 'bg-white border-gray-200'
        }`}
      >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <SoftIcon name="sparkles" className={`w-12 h-12 flex-shrink-0 ${isActive ? '' : 'grayscale opacity-60'}`} />
          <div>
            <h3 className="text-lg font-bold text-neutral-800">{t('agencies:featured.subscription.featuredAgency', 'Featured Agency')}</h3>
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-semibold ${getStatusColor(
                subscription.status
              )}`}
            >
              {getStatusIcon(subscription.status)}
              <span className="capitalize">{subscription.status}</span>
            </div>
          </div>
        </div>
        {/* Boost Your Visibility link */}
        {onUpgrade && (
          <button
            onClick={onUpgrade}
            className="text-sm text-primary hover:text-primary-dark font-medium hover:underline transition-colors"
          >
            {t('agencies:featured.subscription.boostVisibility', 'Boost Your Visibility')}
          </button>
        )}
      </div>

      <div className="space-y-3">
        {/* Interactive Progress Bar */}
        {isActive && daysRemaining >= 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-neutral-700">
                <SoftIcon name={subscription.isTrial ? 'party' : 'calendar'} className="inline-block w-5 h-5 mr-1 align-[-4px]" />
                {subscription.isTrial ? t('agencies:featured.subscription.freeTrialProgress', 'Free Trial Progress') : t('agencies:featured.subscription.subscriptionPeriod', 'Subscription Period')}
              </span>
              <span className={`font-bold ${daysRemaining <= 3 ? 'text-red-600 animate-pulse' : daysRemaining <= 7 ? 'text-yellow-600' : 'text-green-600'}`}>
                {t('agencies:featured.subscription.daysLeft', '{{count}} days left', { count: daysRemaining })}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden shadow-inner">
              <div
                className={`h-full bg-gradient-to-r ${getProgressColor()} transition-all duration-500 ease-out relative`}
                style={{ width: `${progressPercentage}%` }}
              >
                {/* Animated shine effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
              </div>

              {/* Days remaining label inside progress bar */}
              {progressPercentage > 20 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold text-white drop-shadow-lg">
                    {Math.round(progressPercentage)}%
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{formatDate(subscription.startDate)}</span>
              <span>{formatDate(subscription.currentPeriodEnd)}</span>
            </div>
          </div>
        )}

        {subscription.isTrial && (
          <div className="bg-blue-100 border border-blue-200 rounded-lg p-3">
            <p className="text-sm font-semibold text-blue-800">
              <SoftIcon name="party" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
              {t('agencies:featured.subscription.freeTrialActive', 'Free Trial Active')}
            </p>
            <p className="text-xs text-blue-600 mt-1">
              {t('agencies:featured.subscription.trialEndsOn', 'Your free trial ends on {{date}}', { date: formatDate(subscription.currentPeriodEnd) })}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-neutral-500">{t('agencies:featured.subscription.interval', 'Interval')}</p>
            <p className="font-semibold text-neutral-800 capitalize">
              {subscription.interval}
            </p>
          </div>
          <div>
            <p className="text-sm text-neutral-500">{t('agencies:featured.subscription.price', 'Price')}</p>
            <p className="font-semibold text-neutral-800">
              €{subscription.price}
              {subscription.discountApplied > 0 && (
                <span className="text-xs text-green-600 ml-2">
                  (-€{subscription.discountApplied})
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-sm text-neutral-500">{t('agencies:featured.subscription.startDate', 'Start Date')}</p>
            <p className="font-semibold text-neutral-800">
              {formatDate(subscription.startDate)}
            </p>
          </div>
          <div>
            <p className="text-sm text-neutral-500">
              {isActive ? t('agencies:featured.subscription.renewsOn', 'Renews On') : t('agencies:featured.subscription.endedOn', 'Ended On')}
            </p>
            <p className="font-semibold text-neutral-800">
              {formatDate(subscription.currentPeriodEnd)}
            </p>
          </div>
        </div>

        {subscription.appliedCouponCode && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-sm text-green-800">
              {t('agencies:featured.subscription.couponApplied', '✓ Coupon {{code}} applied', { code: subscription.appliedCouponCode })}
            </p>
          </div>
        )}

        {subscription.cancelAtPeriodEnd && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              <SoftIcon name="warning" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
              {t('agencies:featured.subscription.cancelAtPeriodEnd', 'Subscription will be canceled at the end of the current period')}
            </p>
          </div>
        )}

        {/* Renewal button for expired/canceled subscriptions */}
        {(subscription.status === 'expired' || subscription.status === 'canceled') && onUpgrade && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4 border border-purple-200">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-neutral-800">
                    <SoftIcon name="refresh" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
                    {t('agencies:featured.subscription.renewStatus', 'Renew Your Featured Status')}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">
                    {t('agencies:featured.subscription.continueVisibility', 'Continue enjoying enhanced visibility and top placement in search results.')}
                  </p>
                </div>
                <button
                  onClick={onUpgrade}
                  className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-purple-600 to-primary text-white font-semibold rounded-lg hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <SoftIcon name="sparkles" className="w-5 h-5 flex-shrink-0" />
                  {t('agencies:featured.subscription.renewNow', 'Renew Now')}
                </button>
              </div>
            </div>

            {/* Pro Tip for expired subscriptions */}
            <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-800">
                <SoftIcon name="lightbulb" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
                {t('agencies:featured.subscription.proTip', 'Pro Tip: Featured agencies get up to 5x more visibility and appear at the top of search results!')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
});

// Memoization comparison function - only re-render if agencyId changes
FeaturedSubscriptionCard.displayName = 'FeaturedSubscriptionCard';

export default FeaturedSubscriptionCard;
