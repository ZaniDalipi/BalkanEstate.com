import React from 'react';
import { useTranslation } from 'react-i18next';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { fmtDate, fmtEur } from '../../../domain/priceFormat';
import type { PriceHistoryView } from '../../../domain/priceHistory';
import StatCard from './StatCard';

/** Current price, the listing price and total change, price per m², and the last change. */
const PriceHistoryStats: React.FC<{ view: PriceHistoryView }> = ({ view }) => {
  const { t, i18n } = useTranslation(['property']);
  const locale = toIntlLocale(i18n.language);
  const { currentPrice, startingPrice, totalDelta, totalPct, isDown, sqft, recordedCount, daysSinceLast, listedAt } = view;

  return (
    // Two columns on phones, more on larger screens.
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3 mb-6">
      <StatCard label={t('property:priceHistorySection.currentPrice', 'Current Price')} value={fmtEur(currentPrice, locale)} color="text-primary" />

      {totalDelta != null && totalPct != null && startingPrice !== currentPrice && (
        <>
          <StatCard label={t('property:priceHistorySection.listedAt', 'Listed At')} value={fmtEur(startingPrice, locale)} />
          <StatCard
            label={t('property:priceHistorySection.totalChange', 'Total Change')}
            value={`${isDown ? '▼' : '▲'} ${fmtEur(Math.abs(totalDelta), locale)}`}
            sub={`${isDown ? '' : '+'}${totalPct.toFixed(1)}%`}
            color={isDown ? 'text-red-600' : 'text-green-600'}
          />
        </>
      )}

      {sqft && sqft > 0 && (
        <StatCard label={t('property:priceHistorySection.pricePerSqm', 'Price / m²')} value={fmtEur(Math.round(currentPrice / sqft), locale)} />
      )}

      <StatCard
        label={recordedCount > 0 ? t('property:priceHistorySection.lastChanged', 'Last Changed') : t('property:priceHistorySection.listed', 'Listed')}
        value={daysSinceLast === 0 ? t('property:priceHistorySection.today', 'Today') : t('property:priceHistorySection.daysAgo', { count: daysSinceLast, defaultValue: '{{count}}d ago' })}
        sub={recordedCount > 0
          ? t('property:priceHistorySection.changesRecorded', { count: recordedCount, defaultValue: 'Changes recorded: {{count}}' })
          : fmtDate(listedAt, locale)}
      />
    </div>
  );
};

export default PriceHistoryStats;
