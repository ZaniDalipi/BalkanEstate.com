import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatEuroShort, type SalesSummary } from '../../domain/profileStats';

/** Revenue, average price, average days on market and count, of the sales shown. */
const SalesSummaryCards: React.FC<{ summary: SalesSummary }> = ({ summary }) => {
  const { t } = useTranslation(['account']);
  const cards: Array<[string, string, string | number]> = [
    ['from-emerald-500 to-emerald-600', 'totalRevenue', formatEuroShort(summary.totalRevenue)],
    ['from-blue-500 to-blue-600', 'avgSalePrice', formatEuroShort(summary.averageSalePrice)],
    ['from-purple-500 to-purple-600', 'avgDaysOnMarket', Math.round(summary.averageDaysOnMarket)],
    ['from-amber-500 to-amber-600', 'totalSalesCount', summary.totalSales],
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(([color, key, value]) => (
        <div key={key} className={`bg-gradient-to-br ${color} rounded-lg p-4 text-white`}>
          <div className="text-sm opacity-90">{t(`account:statistics.${key}`)}</div>
          <div className="text-2xl font-bold">{value}</div>
        </div>
      ))}
    </div>
  );
};

export default SalesSummaryCards;
