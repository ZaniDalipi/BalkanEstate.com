import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon } from '@/src/shared/icons';
import type { User } from '@/src/shared/types/models';
import { isAgentUser } from '../../../domain/agencyManagement';
import { useAgencyManagement } from '../../hooks/management/useAgencyManagement';
import CouponJoinForm from './CouponJoinForm';
import CouponRedeemedCard from './CouponRedeemedCard';
import CurrentAgencyCard from './CurrentAgencyCard';
import InvitationJoinForm from './InvitationJoinForm';
import JoinMethodToggle from './JoinMethodToggle';
import PendingJoinRequestsList from './PendingJoinRequestsList';

interface AgencyManagementSectionProps {
  currentUser: User;
  onAgencyChange: () => void;
}

/** An agent's agency in their account: join (code or coupon), switch or leave. */
const AgencyManagementSection: React.FC<AgencyManagementSectionProps> = ({ currentUser, onAgencyChange }) => {
  const { t } = useTranslation(['agencies', 'common']);
  const m = useAgencyManagement(currentUser, onAgencyChange);
  const { isIndependent } = m.current;
  const isAgent = isAgentUser(currentUser);

  return (
    <div className="space-y-4">
      <CurrentAgencyCard
        label={m.current.label}
        isIndependent={isIndependent}
        showActions={!m.showForm}
        busy={m.loading}
        onJoin={m.openForm}
        onLeave={m.leave}
      />

      <PendingJoinRequestsList requests={m.pending} />

      {m.showForm && (
        <div className="p-6 bg-blue-50 border-2 border-blue-200 rounded-lg animate-fade-in">
          <h4 className="text-lg font-semibold text-blue-900 mb-4">
            {isIndependent ? t('agencies:management.joinAnAgency', 'Join an Agency') : t('agencies:management.switchToDifferent', 'Switch to a Different Agency')}
          </h4>

          {!isIndependent && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <ExclamationTriangleIcon className="w-4 h-4 inline mr-1" />
                {t('agencies:management.currentlyWith', 'You are currently with {{name}}. Switching will remove you from your current agency.', { name: currentUser.agencyName })}
              </p>
            </div>
          )}

          {m.redeemed ? (
            <CouponRedeemedCard redeemed={m.redeemed} onDone={m.cancel} />
          ) : (
            <>
              <JoinMethodToggle value={m.joinMethod} onChange={m.setJoinMethod} />
              {m.joinMethod === 'invitation' ? <InvitationJoinForm m={m} /> : <CouponJoinForm m={m} isAgent={isAgent} />}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AgencyManagementSection;
