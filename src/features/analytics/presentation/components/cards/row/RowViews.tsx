import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@/src/shared/icons';

interface RowViewsProps {
  periodViews: number;
  totalViews: number;
  /** Change against the previous period in %, or null when there is nothing to compare. */
  trend: number | null;
  /** Text colour class from the listing's performance. */
  performanceColor: string;
}

/** The period's views, the trend against the previous period, and the all-time total. */
const RowViews: React.FC<RowViewsProps> = ({ periodViews, totalViews, trend, performanceColor }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="flex-shrink-0 text-right min-w-[64px]">
      <p className={`text-xl font-bold leading-tight ${performanceColor}`}>{periodViews}</p>
      {trend !== null && (
        <p
          className={`flex items-center justify-end gap-0.5 text-[11px] font-semibold ${
            trend >= 0 ? 'text-green-600' : 'text-red-500'
          }`}
          title={t('analytics:properties.vsPreviousPeriod')}
        >
          {trend >= 0 ? (
            <ArrowTrendingUpIcon className="h-3 w-3" />
          ) : (
            <ArrowTrendingDownIcon className="h-3 w-3" />
          )}
          {trend > 0 ? '+' : ''}
          {trend}%
        </p>
      )}
      <p className="text-[10px] text-neutral-400">
        {t('analytics:properties.totalViews', { count: totalViews })}
      </p>
    </div>
  );
};

export default RowViews;
