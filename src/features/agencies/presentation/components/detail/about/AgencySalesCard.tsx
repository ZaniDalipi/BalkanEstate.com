import React from 'react';
import { formatPrice } from '@/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SalesStats } from '../../../../domain/agencyStats';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const Tile: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/60">
    <p className="text-xs text-slate-500 font-medium mb-1 uppercase tracking-wider">{label}</p>
    {children}
  </div>
);

/** The agency's sales record (shown once it has sold something). Prices in the agency's country's currency. */
const AgencySalesCard: React.FC<{ stats: SalesStats; country?: string }> = ({ stats, country }) => {
  const t = useAgencyT();
  const price = (value: number) => formatPrice(value, country || 'Serbia');
  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-6 md:p-8 mb-8 border border-slate-100 overflow-hidden relative">
      <div className="relative">
        <div className="flex items-center gap-3 mb-6">
          <SoftIcon name="chart" className="w-10 h-10 flex-shrink-0" />
          <h2 className="text-xl font-bold text-slate-900">{t('salesPerformance.title')}</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          <Tile label={t('salesPerformance.salesLast12Months')}>
            <p className="text-2xl md:text-3xl font-bold text-slate-900">{stats.salesLast12Months}</p>
          </Tile>
          <Tile label={t('salesPerformance.totalSales')}>
            <p className="text-2xl md:text-3xl font-bold text-green-600">{stats.totalSales}</p>
          </Tile>
          <Tile label={t('salesPerformance.priceRange')}>
            <p className="text-sm md:text-base font-bold text-slate-700">
              {stats.minPrice > 0 && stats.maxPrice > 0 ? <>{price(stats.minPrice)} - {price(stats.maxPrice)}</> : t('stats.notAvailable')}
            </p>
          </Tile>
          <Tile label={t('salesPerformance.averagePrice')}>
            <p className="text-lg md:text-xl font-bold text-primary">
              {stats.averagePrice > 0 ? price(stats.averagePrice) : t('stats.notAvailable')}
            </p>
          </Tile>
        </div>
      </div>
    </div>
  );
};

export default AgencySalesCard;
