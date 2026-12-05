import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  hasSaleFilters, NO_SALE_FILTERS, type SaleDateFilter, type SaleFilters, type SalePriceFilter, type SaleTypeFilter,
} from '../../domain/profileStats';

const TYPES: readonly SaleTypeFilter[] = ['all', 'apartment', 'house', 'villa', 'land', 'commercial'];
const DATES: readonly SaleDateFilter[] = ['all', 'thisMonth', 'last3Months', 'last6Months', 'thisYear', 'lastYear'];
const PRICES: ReadonlyArray<[SalePriceFilter, string]> = [
  ['all', 'all'], ['under100k', 'under100k'], ['100k-500k', '100kTo500k'], ['500k-1m', '500kTo1m'], ['over1m', 'over1m'],
];
const SELECT = 'px-3 py-1.5 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary';
const DOWNLOAD = 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4';
const LOCK = 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z';

const Glyph: React.FC<{ d: string }> = ({ d }) => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);

interface Props {
  filters: SaleFilters;
  onChange: (f: SaleFilters) => void;
  shown: number;
  total: number;
  canDownload: boolean;
  onDownload: () => void;
}

/** Type, date and price filters, clear, and the CSV download (or its paid-plan lock). */
const SalesFiltersBar: React.FC<Props> = ({ filters, onChange, shown, total, canDownload, onDownload }) => {
  const { t } = useTranslation(['account']);
  const filtering = hasSaleFilters(filters);
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-4">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <span className="text-sm font-semibold text-neutral-700">{t('account:statistics.filters')}:</span>
        <select value={filters.type} onChange={(e) => onChange({ ...filters, type: e.target.value as SaleTypeFilter })} className={SELECT}>
          {TYPES.map(v => <option key={v} value={v}>{t(`account:statistics.filterTypes.${v}`)}</option>)}
        </select>
        <select value={filters.date} onChange={(e) => onChange({ ...filters, date: e.target.value as SaleDateFilter })} className={SELECT}>
          {DATES.map(v => <option key={v} value={v}>{t(`account:statistics.filterDates.${v}`)}</option>)}
        </select>
        <select value={filters.price} onChange={(e) => onChange({ ...filters, price: e.target.value as SalePriceFilter })} className={SELECT}>
          {PRICES.map(([v, key]) => <option key={v} value={v}>{t(`account:statistics.filterPrices.${key}`)}</option>)}
        </select>
        {filtering && (
          <button type="button" onClick={() => onChange(NO_SALE_FILTERS)} className="px-3 py-1.5 text-sm text-red-600 hover:text-red-700 font-medium">
            {t('account:statistics.clearFilters')}
          </button>
        )}
        <div className="flex-1" />
        {canDownload ? (
          <button
            type="button"
            onClick={onDownload}
            disabled={shown === 0}
            className="flex items-center gap-2 px-4 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Glyph d={DOWNLOAD} />
            {t('account:statistics.downloadCSV')}
          </button>
        ) : (
          <div className="flex items-center gap-2 px-4 py-1.5 text-sm bg-neutral-100 text-neutral-500 rounded-lg cursor-not-allowed" title={t('account:statistics.upgradeToDownload')}>
            <Glyph d={LOCK} />
            <span>{t('account:statistics.proEnterprise')}</span>
          </div>
        )}
      </div>
      {filtering && <div className="text-xs text-neutral-500">{t('account:statistics.showingOfSales', { shown, total })}</div>}
    </div>
  );
};

export default SalesFiltersBar;
