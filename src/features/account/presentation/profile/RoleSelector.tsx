import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Role } from '../../domain/accountUser';
import { blockedByAgency, canPickRole, PICKABLE_ROLES } from '../../domain/roles';
import { AgencyBlockCard, RoleHintCard } from './RoleHintCard';
import { ROLE_PILLS } from './roleStyle';

interface Props {
  selectedRole: Role;
  originalRole: Role;
  agencyId?: string;
  agencyName?: string;
  onChange: (role: Role) => void;
}

const pillClass = (active: boolean, pending: boolean, disabled: boolean) => `flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 flex-1 min-w-0 ${
  active ? 'bg-white/70 text-primary shadow-md backdrop-blur-sm border border-white/50'
    : pending ? 'bg-white/50 text-neutral-700 border border-white/40 ring-2 ring-primary/20'
    : disabled ? 'text-neutral-400 cursor-not-allowed opacity-50'
    : 'text-neutral-600 hover:bg-white/40 border border-transparent'}`;

/** Buyer / private seller / agent pills; picking one shows what it offers before switching. */
const RoleSelector: React.FC<Props> = ({ selectedRole, originalRole, agencyId, agencyName, onChange }) => {
  const { t } = useTranslation(['account']);
  const [pending, setPending] = useState<Role | null>(null);

  const pick = (role: Role) => {
    if (!canPickRole(originalRole, role)) return;
    setPending(role === selectedRole ? null : role);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1 bg-white/30 backdrop-blur-md p-1 rounded-2xl border border-white/40 shadow-sm">
        {PICKABLE_ROLES.map(role => {
          const disabled = !canPickRole(originalRole, role);
          return (
            <button
              key={role}
              type="button"
              onClick={() => pick(role)}
              disabled={disabled}
              aria-pressed={selectedRole === role}
              title={disabled ? t('roles.agentCannotSwitchToBuyer') : ''}
              className={pillClass(selectedRole === role, pending === role, disabled)}
            >
              <SoftIcon name={ROLE_PILLS[role].icon} className="w-5 h-5 hidden xs:inline sm:inline" />
              <span className="truncate">{t(ROLE_PILLS[role].labelKey)}</span>
            </button>
          );
        })}
      </div>

      {pending && (blockedByAgency(pending, agencyId)
        ? <AgencyBlockCard agencyName={agencyName} onCancel={() => setPending(null)} />
        : <RoleHintCard role={pending} onCancel={() => setPending(null)} onConfirm={() => { onChange(pending); setPending(null); }} />)}
    </div>
  );
};

export default RoleSelector;
