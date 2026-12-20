import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatEuroShort, type SalesSummary } from '../../domain/profileStats';

/** Revenue, average price, average days on market and count, of the sales shown. */
const SalesSummaryCards: React.FC<{ summary: SalesSummary }> = ({ summary }) => {
  const { t } = useTranslation(['account']);
  const cards: Array<[string, string, string | number]> = [
    ['bg-emerald-500', 'totalRevenue', formatEuroShort(summary.totalRevenue)],
    ['bg-primary', 'avgSalePrice', formatEuroShort(summary.averageSalePrice)],
    ['bg-primary', 'avgDaysOnMarket', Math.round(summary.averageDaysOnMarket)],
    ['bg-amber-500', 'totalSalesCount', summary.totalSales],
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(([color, key, value]) => (
        <div key={key} className={`${color} rounded-lg p-4 text-white`}>
          <div className="text-sm opacity-90">{t(`account:statistics.${key}`)}</div>
          <div className="text-2xl font-bold">{value}</div>
        </div>
      ))}
    </div>
  );
};

export default SalesSummaryCards;
