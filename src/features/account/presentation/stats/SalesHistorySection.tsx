import React from 'react';
import { useTranslation } from 'react-i18next';
import { HomeIcon } from '@/src/shared/icons';
import { salesCsv, salesCsvName } from '../../domain/profileStats';
import { downloadCsv } from '../dom/downloadCsv';
import SalesFiltersBar from './SalesFiltersBar';
import SalesSummaryCards from './SalesSummaryCards';
import SoldPropertyCard from './SoldPropertyCard';
import type { SalesHistoryState } from './useSalesHistory';

/** The agent's sold properties, opened on demand, filtered, summed, and downloadable on a paid plan. */
const SalesHistorySection: React.FC<{ sales: SalesHistoryState; canDownload: boolean }> = ({ sales, canDownload }) => {
  const { t } = useTranslation(['account', 'common']);
  const { history, filtered } = sales;
  const download = () => {
    if (canDownload && filtered.length > 0) downloadCsv(salesCsv(filtered), salesCsvName(new Date()));
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-neutral-800">{t('account:statistics.salesHistory')}</h3>
        <button type="button" onClick={sales.toggle} disabled={sales.loading} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50">
          {sales.loading ? t('common:loading') : sales.shown ? t('account:statistics.hideHistory') : t('account:statistics.viewHistory')}
        </button>
      </div>

      {history && (
        <div className="space-y-4">
          <SalesFiltersBar
            filters={sales.filters}
            onChange={sales.setFilters}
            shown={filtered.length}
            total={history.sales.length}
            canDownload={canDownload}
            onDownload={download}
          />
          <SalesSummaryCards summary={sales.summary} />
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((sale) => <SoldPropertyCard key={sale._id} sale={sale} />)}
            </div>
          ) : (
            <div className="text-center py-12 bg-neutral-50 rounded-xl border border-neutral-200">
              <HomeIcon className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
              <p className="text-neutral-600 font-medium">{t('account:statistics.noSalesMatchFilters')}</p>
              <p className="text-sm text-neutral-500 mt-1">{t('account:statistics.tryAdjustingFilters')}</p>
            </div>
          )}
          {history.pagination.total > history.pagination.limit && (
            <div className="text-center text-sm text-neutral-600">
              {t('account:statistics.showingOfTotalSales', { shown: filtered.length, total: history.pagination.total })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SalesHistorySection;
