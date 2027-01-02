import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { UserRole } from '@/types';
import type { SellerRole } from '../../domain/switchRole';

const TEXTS: Record<SellerRole, { icon: SoftIconName; key: string; title: string; description: string; features: string[] }> = {
  [UserRole.PRIVATE_SELLER]: {
    icon: 'home', key: 'privateSeller', title: 'Private Seller', description: 'List your own properties without agency affiliation.',
    features: ["Post up to your plan's listing limit", 'Manage & promote your listings', 'Receive direct buyer inquiries'],
  },
  [UserRole.AGENT]: {
    icon: 'building', key: 'agent', title: 'Real Estate Agent', description: 'Full professional tools. Requires a valid license number.',
    features: ['Agent profile & verified badge', 'Higher listing limits & promotions', 'Join or manage an agency'],
  },
};

interface Props { role: SellerRole; selected: boolean; disabled: boolean; onSelect: () => void }

/** One role to choose, with what it is for. */
const RoleOption: React.FC<Props> = ({ role, selected, disabled, onSelect }) => {
  const { t } = useTranslation(['account', 'seller']);
  const { icon, key, title, description, features } = TEXTS[role];
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-primary/40 ${selected ? 'border-primary bg-primary/5' : 'border-slate-200 hover:border-slate-300'} ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
      <input type="radio" name="seller-role" checked={selected} disabled={disabled} onChange={onSelect} className="mt-1 h-5 w-5 flex-shrink-0 accent-primary" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-bold text-slate-900"><SoftIcon name={icon} className="h-7 w-7 flex-shrink-0" />{t(`account:roles.hints.${key}.title`, title)}</span>
        {/* Agents may leave the license out, so the hint for the account page doesn't fit here */}
        <span className="mt-1 block text-sm text-slate-600">{role === UserRole.AGENT ? t('seller:switchRole.agentHint', 'For professionals. A license number is optional.') : t(`account:roles.hints.${key}.description`, description)}</span>
        <span className="mt-2 block space-y-1 landscape:hidden sm:landscape:block">
          {features.map((feature, n) => (
            <span key={feature} className="flex items-start gap-1.5 text-xs text-slate-600"><SoftIcon name="check" className="h-4 w-4 flex-shrink-0" />{t(`account:roles.hints.${key}.f${n + 1}`, feature)}</span>
          ))}
        </span>
      </span>
    </label>
  );
};

export default RoleOption;
