import React from 'react';
import { useTranslation } from 'react-i18next';
import { User, UserRole } from '@/types';
import { useMyPlan } from '@/src/features/my-plan';
import { SoftIcon } from '@/src/shared/illustrations';
import { couponsOf, planNameOf } from '../domain/roleCard';
import BuyerNotice from './roleSelector/BuyerNotice';
import RoleCard from './roleSelector/RoleCard';

interface RoleSelectorProps {
  currentUser: User;
  selectedRole: UserRole;
  onRoleSelect: (role: UserRole) => void;
  /** A buyer wants to become a seller or an agent. */
  onSwitchRole: () => void;
}

/** Somebody who registered as an agent, in any of the ways an account can show it. */
const isAgent = ({ availableRoles, role, agentId, licenseNumber }: User): boolean =>
  !!availableRoles?.includes(UserRole.AGENT) || role === UserRole.AGENT || !!agentId || !!licenseNumber;

/** The server refuses these; Buyer Pro may have a few online. */
const mayNotPost = ({ role, subscription }: User): boolean => role === UserRole.BUYER && (subscription?.tier ?? 'free') === 'free';

/** Private or agent: in an agency, an agent posts for the agency. Each card shows what is left on its side. */
const RoleSelector: React.FC<RoleSelectorProps> = ({ currentUser, selectedRole, onRoleSelect, onSwitchRole }) => {
  const { t } = useTranslation(['seller']);
  const { plan, isLoading } = useMyPlan(currentUser.id);
  const { subscription } = currentUser;
  const agent = isAgent(currentUser);
  if (mayNotPost(currentUser)) return <div className="mb-6"><BuyerNotice onSwitchRole={onSwitchRole} /></div>;
  const shared = { plan, isLoading, planName: planNameOf(subscription), coupons: couponsOf(subscription) };

  return (
    <div className="glass-fieldset mb-6 border-blue-200 p-4 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <h3 className="text-lg font-bold text-gray-800">{t('seller:roleSelector.title', 'Post Listing As')}</h3>
        <div className="glass-divider flex-1" />
      </div>
      <p className="mb-4 text-sm text-gray-500">{t('seller:roleSelector.description', 'Choose how to post this listing. Private listings and listings for your agency are counted separately.')}</p>

      <div className={`grid grid-cols-1 gap-4 ${agent ? 'sm:grid-cols-2' : ''}`}>
        <RoleCard {...shared} role="private_seller" icon="home" label={t('seller:roleSelector.privateSeller', 'Private Seller')} posted={subscription?.privateSellerCount ?? 0}
          isSelected={selectedRole === UserRole.PRIVATE_SELLER} onSelect={() => onRoleSelect(UserRole.PRIVATE_SELLER)} />
        {agent && (
          <RoleCard {...shared} role="agent" icon="building" label={t('seller:roleSelector.agent', 'Agent')} posted={subscription?.agentCount ?? 0} agencyName={plan?.membership?.name ?? currentUser.agencyName}
            isSelected={selectedRole === UserRole.AGENT} onSelect={() => onRoleSelect(UserRole.AGENT)} />
        )}
      </div>

      {!agent && (
        <div className="glass-fieldset mt-4 flex items-start gap-2 border-blue-200 p-3">
          <SoftIcon name="building" className="h-6 w-6 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-blue-700">{t('seller:roleSelector.becomeAgent.title', 'Want to post as an agent?')}</p>
            <p className="mt-0.5 text-xs text-blue-700">{t('seller:roleSelector.becomeAgent.description', 'You can register as a real estate agent from your Profile Settings to unlock agent features.')}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoleSelector;
