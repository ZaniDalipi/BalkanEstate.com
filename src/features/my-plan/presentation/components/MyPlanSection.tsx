import React from 'react';
import { needsPro } from '../../domain/proOffer';
import { useMyPlan } from '../hooks/useMyPlan';
import HidingNotice from './HidingNotice';
import LoadFailed from './LoadFailed';
import MembershipNotice from './MembershipNotice';
import MyListingsCard from './MyListingsCard';
import ProOffers from './ProOffers';
import Shimmer from './Shimmer';

/** On the account page: their agency, what is about to change, listings left, and what Pro would add. */
const MyPlanSection: React.FC<{ userId: string }> = ({ userId }) => {
  const { plan, isLoading, hasFailed, retry } = useMyPlan(userId);
  if (isLoading) return <div data-testid="my-plan-loading" aria-busy="true" className="mb-6 rounded-xl border border-neutral-200 bg-white p-5"><Shimmer className="h-9 w-48" /><Shimmer className="mt-4 h-24 w-full" /></div>;
  if (hasFailed || !plan) return <div className="mb-6"><LoadFailed onRetry={retry} /></div>;
  return (
    <div className="mb-6 space-y-4 animate-fade-in motion-reduce:animate-none">
      {plan.hiding && <HidingNotice hiding={plan.hiding} />}
      {plan.membership && <MembershipNotice membership={plan.membership} plan={plan} />}
      <MyListingsCard plan={plan} />
      {needsPro(plan) && <ProOffers plan={plan} />}
    </div>
  );
};

export default MyPlanSection;
