import React from 'react';
import { useTranslation } from 'react-i18next';
import { isNearlyUsedUp, isUsedUp, type Side } from '../../domain/plan';
import { usePlanDate } from '../hooks/usePlanDate';

const barColor = (side: Side): string => (isUsedUp(side) ? 'bg-red-500' : isNearlyUsedUp(side) ? 'bg-amber-500' : 'bg-emerald-500');

/** How many listings are left on one side: a number, a bar, and when new ones start. */
const ListingsLeft: React.FC<{ side: Side; compact?: boolean }> = ({ side, compact = false }) => {
  const { t } = useTranslation(['myPlan']);
  const planDate = usePlanDate();
  const { limit, used, left, renewsAt } = side.amount;
  if (side.of === 'agency' && !side.amount.runs) {
    return <p className="text-sm text-amber-700">{t('myPlan:listings.paused', "The agency's plan has ended. Nobody can post for it until it is renewed.")}</p>;
  }

  const per = side.of === 'agency' ? 'year' : side.amount.per;
  const LEFT = { month: 'Left this month', year: 'Left this year', online: 'You can still add' } as const;
  const usedText = per === 'online' ? t('myPlan:listings.online', { defaultValue: '{{used}} of {{limit}} online', used, limit }) : t('myPlan:listings.used', { defaultValue: '{{used}} of {{limit}} used', used, limit });
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-neutral-600">{t(`myPlan:listings.left.${per}`, LEFT[per])}</span>
        <span className={`font-bold tabular-nums ${compact ? 'text-base' : 'text-2xl'} ${isUsedUp(side) ? 'text-red-600' : 'text-neutral-900'}`}>{left}</span>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)} aria-label={usedText} className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-200">
        <div className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${barColor(side)}`} style={{ width: `${limit > 0 ? Math.min(100, (used / limit) * 100) : 0}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-neutral-500">
        {usedText}
        {renewsAt && <> · {t('myPlan:listings.renews', { defaultValue: 'New ones on {{date}}', date: planDate(renewsAt) })}</>}
      </p>
    </div>
  );
};

export default ListingsLeft;
