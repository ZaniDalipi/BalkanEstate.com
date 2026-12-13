import React from 'react';
import type { Development } from '../../../../domain/types';
import { MilestonesEditor } from './MilestonesEditor';
import { NearbyEditor } from './NearbyEditor';
import { PaymentPlanEditor } from './PaymentPlanEditor';
import { SpecificationsEditor } from './SpecificationsEditor';

interface ProfilePanelProps {
  development: Development;
  canEdit: boolean;
}

/**
 * "Project info" tab: what buyers read on the residence page beyond its
 * homes. Each card saves on its own; the server re-checks every value and
 * every permission.
 */
export const ProfilePanel: React.FC<ProfilePanelProps> = ({ development, canEdit }) => (
  <div className="space-y-4">
    <SpecificationsEditor development={development} canEdit={canEdit} />
    <MilestonesEditor development={development} canEdit={canEdit} />
    <PaymentPlanEditor development={development} canEdit={canEdit} />
    <NearbyEditor development={development} canEdit={canEdit} />
  </div>
);
