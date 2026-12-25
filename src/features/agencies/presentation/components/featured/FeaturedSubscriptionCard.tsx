import React from 'react';
import { usePublicProducts } from '@/src/shared/query/hooks/useProducts';
import { useFeaturedSubscription } from '../../hooks/useFeaturedSubscription';
import { planProgress } from '../../../domain/featuredPlan';
import { shimmerStyles } from './subscription-card/shimmerStyles';
import { FeaturedWithoutPlan } from './subscription-card/FeaturedWithoutPlan';
import { FeatureYourAgencyCard } from './subscription-card/FeatureYourAgencyCard';
import { PlanStatusHeader } from './subscription-card/PlanStatusHeader';
import { PlanProgress } from './subscription-card/PlanProgress';
import { PlanDetails } from './subscription-card/PlanDetails';
import { RenewFeaturedPrompt } from './subscription-card/RenewFeaturedPrompt';

interface FeaturedSubscriptionCardProps {
  agencyId: string;
  onUpgrade?: () => void;
}

const FeaturedSubscriptionCard: React.FC<FeaturedSubscriptionCardProps> = React.memo(({
  agencyId,
  onUpgrade,
}) => {
  const { subscription, agencyStatus, loading } = useFeaturedSubscription(agencyId);
  const { data: products = [] } = usePublicProducts();
  // The cheapest featured plan, for the "from €…/week" price.
  const startingPrice = products.find(p => p.productId === 'featured_agency_7days')?.price || null;

  const { daysRemaining, progressPercentage } = subscription
    ? planProgress(subscription.startDate, subscription.currentPeriodEnd)
    : { daysRemaining: 0, progressPercentage: 0 };

  if (loading) {
    return (
      <>
        <style>{shimmerStyles}</style>
        <div className="bg-white rounded-xl shadow-md p-6 ">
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
          <FeaturedWithoutPlan agencyStatus={agencyStatus} />
        </>
      );
    }

    // No subscription and not featured - show upgrade option
    return (
      <>
        <style>{shimmerStyles}</style>
        <FeatureYourAgencyCard startingPrice={startingPrice} onUpgrade={onUpgrade} />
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
            ? 'bg-blue-50 border-purple-200'
            : 'bg-white border-gray-200'
        }`}
      >
      <PlanStatusHeader subscription={subscription} onUpgrade={onUpgrade} />

      <div className="space-y-3">
        {/* Interactive Progress Bar */}
        {isActive && daysRemaining >= 0 && (
          <PlanProgress subscription={subscription} daysRemaining={daysRemaining} progressPercentage={progressPercentage} />
        )}

        <PlanDetails subscription={subscription} isActive={isActive} />

        {/* Renewal button for expired/canceled subscriptions */}
        {(subscription.status === 'expired' || subscription.status === 'canceled') && onUpgrade && (
          <RenewFeaturedPrompt onUpgrade={onUpgrade} />
        )}
      </div>
    </div>
    </>
  );
});

// Memoization comparison function - only re-render if agencyId changes
FeaturedSubscriptionCard.displayName = 'FeaturedSubscriptionCard';

export default FeaturedSubscriptionCard;
