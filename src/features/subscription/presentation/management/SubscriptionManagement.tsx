import React from 'react';
import PaymentWindow from '@/src/features/payments/PaymentWindow.lazy';
import { RoomStylerUsageCard } from '@/src/features/room-styler';
import { useSubscriptionManagement } from './hooks/useSubscriptionManagement';
import LoadingView from './views/LoadingView';
import NoSubscriptionView from './views/NoSubscriptionView';
import ManagementHeader from './views/ManagementHeader';
import PlanCard from './views/PlanCard';
import ListingUsageCard from './views/usage/ListingUsageCard';
import PlanFeatures from './views/PlanFeatures';
import AgencyTeamSection from './views/team/AgencyTeamSection';
import CouponInfoCard from './views/CouponInfoCard';
import PendingCancellationNotice from './views/PendingCancellationNotice';
import CancelledNotice from './views/CancelledNotice';
import SubscriptionSettings from './views/SubscriptionSettings';
import ProratedInfo from './views/ProratedInfo';
import UpgradeConfirmDialog from './views/dialogs/UpgradeConfirmDialog';
import CancelDialog from './views/dialogs/CancelDialog';
import RequestMoreDialog from './views/dialogs/RequestMoreDialog';
import UpgradeOptionsGrid from './upgrade/UpgradeOptionsGrid';

/**
 * The account's subscription tab: the plan, its usage and features, the agency
 * owner's team, cancelling or restoring, and upgrading through the checkout.
 */
const SubscriptionManagement: React.FC<{ userId: string }> = () => {
  const m = useSubscriptionManagement();
  const { user, subscriptionDetails: details, selectedPlanForPayment: plan } = m;

  if (m.loading) return <LoadingView />;
  if (m.showNoSubscription || !details) return <NoSubscriptionView m={m} />;

  return (
    <div className="space-y-6">
      <ManagementHeader m={m} />
      <PlanCard m={m} />
      <RoomStylerUsageCard enabled={!!user} />
      <ListingUsageCard m={m} />
      <PlanFeatures m={m} />
      {m.agencyTeamData && user?.isEnterpriseTier && <AgencyTeamSection m={m} />}
      {details.isCoupon && <CouponInfoCard m={m} />}
      {m.isPendingCancellation && <PendingCancellationNotice m={m} />}
      {m.isCancelledButActive && !m.isPendingCancellation && <CancelledNotice m={m} />}
      {!m.isPendingCancellation && !m.isCancelledButActive && details.isActive && <SubscriptionSettings m={m} />}
      {m.transformedUpgradeOptions.length > 0 && (
        <UpgradeOptionsGrid
          options={m.transformedUpgradeOptions}
          onUpgradeClick={m.handleUpgradeClick}
          isLoading={false}
          error={null}
          currentPlanKey={details.currentPlanKey}
        />
      )}
      {!details.isCoupon && details.currentPlan.price > 0 && details.isActive && <ProratedInfo m={m} />}
      {m.showUpgradeModal && m.selectedUpgrade && <UpgradeConfirmDialog m={m} />}
      {m.showCancelModal && <CancelDialog m={m} />}
      {plan && (
        <PaymentWindow
          isOpen={m.showPaymentWindow}
          onClose={m.closePaymentWindow}
          planName={plan.name}
          planPrice={plan.price}
          planInterval={plan.interval}
          userRole={user?.role === 'agent' ? 'agent' : 'private_seller'}
          userEmail={user?.email}
          userCountry={user?.country}
          onSuccess={m.handlePaymentSuccess}
          onError={m.handlePaymentError}
          productId={plan.productId}
        />
      )}
      {m.showRequestMoreModal && <RequestMoreDialog m={m} />}
    </div>
  );
};

export default SubscriptionManagement;
