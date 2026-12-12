import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props { monthlyUsage: { monthlyAllowance: number; remaining: number }; deferred: number }

/** How much of the month's import allowance is used, and how many listings wait for next month. */
const MonthlyQuotaCard: React.FC<Props> = ({ monthlyUsage, deferred }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
      <div className="bg-amber-50 border border-amber-200/60 rounded-xl px-4 py-3 space-y-1.5">
        <div className="flex justify-between text-xs font-semibold text-amber-800">
          <span>{t('listingFeeds:monthlyLimit')}</span>
          <span className="tabular-nums">{monthlyUsage.monthlyAllowance - monthlyUsage.remaining} / {monthlyUsage.monthlyAllowance}</span>
        </div>
        <div className="h-1.5 bg-white/60 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-300"
               style={{ width: `${Math.min(100, ((monthlyUsage.monthlyAllowance - monthlyUsage.remaining) / monthlyUsage.monthlyAllowance) * 100)}%` }}/>
        </div>
        {deferred > 0 && (
          <p className="text-[11px] text-amber-700">{t('listingFeeds:deferredHint', { count: deferred })}</p>
        )}
      </div>
  );
};

export default MonthlyQuotaCard;
