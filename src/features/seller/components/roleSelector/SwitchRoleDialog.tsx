import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AgentLicenseModal from '@/components/shared/AgentLicenseModal';
import { localizePath } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import { hasPlanToJoinAgency } from '@/src/shared/utils/subscriptionHelpers';
import { UserRole, type User } from '@/types';
import { missingFor, type SellerRole } from '../../domain/switchRole';
import { useSwitchRole } from '../../hooks/useSwitchRole';
import RoleOption from './RoleOption';

interface Props {
  user: User;
  onClose: () => void;
  onSwitched: (role: SellerRole) => void;
}

const ROLES: readonly SellerRole[] = [UserRole.PRIVATE_SELLER, UserRole.AGENT];

/** Becoming a seller or an agent over the listing form, which keeps everything that was filled in. */
const SwitchRoleDialog: React.FC<Props> = ({ user, onClose, onSwitched }) => {
  const { t } = useTranslation(['seller']);
  const [role, setRole] = useState<SellerRole>(UserRole.PRIVATE_SELLER);
  const { asking, isSaving, problem, choose, submitDetails, stopAsking, clearProblem } = useSwitchRole(user, onSwitched);

  if (asking) {
    return (
      <AgentLicenseModal isOpen onClose={stopAsking} onSubmit={submitDetails}
        currentLicenseNumber={user.licenseNumber} currentAgentId={user.agentId} currentPhone={user.phone}
        phoneOnly={missingFor(asking, user) === 'phone'} hasProSubscription={hasPlanToJoinAgency(user.subscription)}
        // A new tab: the listing they are writing stays open
        onNavigateToPricing={() => window.open(localizePath(paths.pricing()), '_blank', 'noopener')} />
    );
  }

  const needsMore = missingFor(role, user) !== 'nothing';
  return (
    <DialogFrame compact title={t('seller:switchRole.title', 'How do you want to post?')} subtitle={t('seller:switchRole.subtitle', 'Your listing stays as you filled it in.')} onClose={onClose} busy={isSaving}
      footer={<DialogButtons onCancel={onClose} onSave={() => { void choose(role); }} saving={isSaving} problem={problem}
        saveLabel={needsMore ? t('seller:switchRole.continue', 'Continue') : t('seller:actions.switchRole', 'Switch Role')} />}>
      <fieldset className="space-y-3">
        <legend className="sr-only">{t('seller:switchRole.title', 'How do you want to post?')}</legend>
        {ROLES.map((option) => <RoleOption key={option} role={option} selected={role === option} disabled={isSaving} onSelect={() => { setRole(option); clearProblem(); }} />)}
      </fieldset>
    </DialogFrame>
  );
};

export default SwitchRoleDialog;
