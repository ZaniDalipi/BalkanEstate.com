import React from 'react';
import { TeamPlans } from '@/src/features/agency-team';
import { MembershipNotice, type MyPlan } from '@/src/features/my-plan';

interface EndedAgencyPlanProps { agencyId: string; plan: MyPlan; membership: NonNullable<MyPlan['membership']> }

/** In place of the dashboard's pages after the agency's plan ended: why, how to renew it, and for the owner the team that is still there. */
const EndedAgencyPlan: React.FC<EndedAgencyPlanProps> = ({ agencyId, plan, membership }) => (
  <div className="space-y-4">
    <MembershipNotice membership={membership} plan={plan} />
    {membership.standing === 'owner' && <TeamPlans agencyId={agencyId} />}
  </div>
);

export default EndedAgencyPlan;
