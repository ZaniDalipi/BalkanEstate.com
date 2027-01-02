import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePlanDate } from '@/src/features/my-plan/presentation/hooks/usePlanDate';
import { isUnlimited, levelOf, type UsageLine } from '../../domain/usage';
import { useLimitName } from '../hooks/useLimitName';
import AskForMore from './AskForMore';

const COLOURS = { fine: 'bg-emerald-500', low: 'bg-amber-500', out: 'bg-red-500' } as const;

/** One limit: how much is used, when new ones start, and asking for more. */
const UsageRow: React.FC<{ line: UsageLine }> = ({ line }) => {
  const { t } = useTranslation(['usage']);
  const nameOf = useLimitName();
  const planDate = usePlanDate();
  const { name, allowed, used, renewsAt, sharedBy } = line;
  const isIncluded = allowed !== 0;
  const level = isIncluded ? levelOf(line) : 'fine';
  const hasBar = isIncluded && !isUnlimited(line);
  const usedText = t('usage:used', { defaultValue: '{{used}} of {{allowed}} used', used, allowed });
  const amount = isUnlimited(line) ? t('usage:unlimited', 'Unlimited') : isIncluded ? usedText : t('usage:notIncluded', 'Not in your plan');
  const facts = [
    sharedBy && t('usage:shared', { defaultValue: 'Shared in {{agency}}', agency: sharedBy }),
    hasBar && renewsAt && t('usage:renews', { defaultValue: 'New ones on {{date}}', date: planDate(renewsAt) }),
  ].filter(Boolean);

  return (
    <li aria-label={nameOf(name)} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-6">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <span className="font-semibold text-neutral-800">{nameOf(name)}</span>
          <span className={`tabular-nums ${level === 'out' ? 'font-semibold text-red-700' : 'text-neutral-600'}`}>{amount}</span>
        </p>
        {hasBar && (
          <div role="progressbar" aria-valuemin={0} aria-valuemax={allowed} aria-valuenow={Math.min(used, allowed)} aria-label={usedText} className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-200">
            <div className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${COLOURS[level]}`} style={{ width: `${Math.min(100, (used / allowed) * 100)}%` }} />
          </div>
        )}
        {facts.length > 0 && <p className="mt-1.5 text-xs text-neutral-500">{facts.join(' · ')}</p>}
      </div>
      {line.mayAsk && <AskForMore name={name} className="sm:w-44 sm:flex-shrink-0" />}
    </li>
  );
};

export default UsageRow;
