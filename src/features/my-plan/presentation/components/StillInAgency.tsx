import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Membership, MyPlan } from '../../domain/plan';
import { useMembershipText } from '../hooks/useMembershipText';
import { useMyPlan } from '../hooks/useMyPlan';
import Shimmer from './Shimmer';

const Place: React.FC<{ membership: Membership; plan: MyPlan }> = ({ membership, plan }) => {
  const { kind, title, text } = useMembershipText(membership, plan);
  const calm = kind === 'seat' || kind === 'code' || kind === 'owner';
  return (
    <div className={`mb-4 flex items-start gap-3 rounded-xl border p-4 text-sm ${calm ? 'border-green-200 bg-green-50 text-green-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
      <SoftIcon name={calm ? 'building' : 'warning'} className="h-8 w-8 flex-shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="mt-1">{text}</p>
      </div>
    </div>
  );
};

/** For somebody whose own plan ended while they are in an agency: that they stay, and what they can still do. */
const StillInAgency: React.FC<{ userId: string }> = ({ userId }) => {
  const { plan, isLoading } = useMyPlan(userId);
  if (isLoading) return <Shimmer className="mb-4 h-24" />;
  return plan?.membership ? <Place membership={plan.membership} plan={plan} /> : null;
};

export default StillInAgency;
