import React from 'react';
import { useTranslation } from 'react-i18next';
import { ListingsLeft, refusalFor, sideOf, useRefusalText, type MyPlan, type PostingRole } from '@/src/features/my-plan';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { CardCoupons } from '../../domain/roleCard';
import PlanBadge from './PlanBadge';

export interface RoleCardProps {
  role: PostingRole;
  icon: SoftIconName;
  label: string;
  planName: string;
  /** Not known when it could not be loaded: the card can still be chosen, and the server decides. */
  plan?: MyPlan;
  isLoading: boolean;
  /** How many of their listings were posted this way. */
  posted: number;
  coupons: CardCoupons | null;
  agencyName?: string;
  isSelected: boolean;
  onSelect: () => void;
}

const Coupons: React.FC<{ coupons: CardCoupons }> = ({ coupons: { featured, highlighted, used } }) => {
  const { t } = useTranslation(['seller']);
  return (
    <div className="mt-3 space-y-1 rounded bg-purple-50 p-2 text-xs text-purple-700">
      <p className="flex items-center gap-1 font-semibold"><SoftIcon name="ticket" className="h-5 w-5" />{t('seller:ui.roleSelector.promotionCoupons', 'Promotion Coupons')}</p>
      <p>{t('seller:ui.roleSelector.featured', 'Featured:')} {featured} · {t('seller:ui.roleSelector.highlighted', 'Highlighted:')} {highlighted}</p>
      {used > 0 && <p>{t('seller:ui.roleSelector.usedThisMonth', 'Used this month:')} {used}</p>}
    </div>
  );
};

/** One way to post: as an agent or as a private seller, with what is left on that side. */
const RoleCard: React.FC<RoleCardProps> = ({ role, icon, label, planName, plan, isLoading, posted, coupons, agencyName, isSelected, onSelect }) => {
  const { t } = useTranslation(['seller']);
  const side = plan && sideOf(plan, role);
  const refusal = plan ? refusalFor(plan, role) : null;
  const refusalText = useRefusalText();
  return (
    <button type="button" onClick={onSelect} disabled={!!refusal} aria-pressed={isSelected}
      className={`relative rounded-xl p-4 text-left transition-all duration-300 ${isSelected ? 'glass-panel border-blue-300 shadow-lg' : 'glass-panel-light hover:bg-gray-100'} ${refusal ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}>
      {isSelected && (
        <svg aria-hidden="true" className="absolute right-2 top-2 h-6 w-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      )}
      <div className="flex items-start gap-3">
        <SoftIcon name={icon} className="h-10 w-10 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2 pr-6">
            <h4 className="font-bold text-gray-800">{label}</h4>
            <PlanBadge plan={planName} />
          </div>
          {agencyName && <p className="mb-2 truncate text-xs text-gray-500">{agencyName}</p>}
          {isLoading && <span data-testid="role-card-loading" className="block h-12 w-full animate-shimmer rounded bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%] motion-reduce:animate-none" />}
          {side && <ListingsLeft side={side} compact />}
          {refusal && refusal.code !== 'AGENCY_PLAN_ENDED' && <p className="mt-1 text-xs font-medium text-red-600">{refusalText(refusal).short}</p>}
          {posted > 0 && <p className="mt-1 text-xs text-gray-500">{t('seller:roleSelector.asRole', { count: posted, role: label.toLowerCase(), defaultValue: '({{count}} as {{role}})' })}</p>}
          {coupons && <Coupons coupons={coupons} />}
        </div>
      </div>
    </button>
  );
};

export default RoleCard;
