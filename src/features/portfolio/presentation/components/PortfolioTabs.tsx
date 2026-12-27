import React from 'react';
import { useTranslation } from 'react-i18next';
import { ListingTypePicture } from '@/src/shared/illustrations';
import type { PortfolioStatus, PortfolioType, PortfolioView } from '../../domain/portfolioView';
import { useStatusNames } from '../hooks/useStatusNames';

interface PortfolioTabsProps {
  view: Pick<PortfolioView, 'tabs' | 'status' | 'types' | 'type'>;
  onStatus: (status: PortfolioStatus) => void;
  onType: (type: PortfolioType) => void;
}

const TONES: Record<PortfolioStatus, { dot: string; count: string }> = {
  active: { dot: 'bg-emerald-500', count: 'bg-emerald-100 text-emerald-700' },
  sold: { dot: 'bg-amber-500', count: 'bg-amber-100 text-amber-700' },
  rented: { dot: 'bg-orange-500', count: 'bg-orange-100 text-orange-700' },
};
const CHIP_ON: Record<PortfolioType, string> = { all: 'bg-slate-800 text-white', sale: 'bg-emerald-600 text-white', rent: 'bg-blue-600 text-white' };
const CHIP_OFF: Record<PortfolioType, string> = {
  all: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  sale: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  rent: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
};
const ROW = '-mx-1 flex gap-1 overflow-x-auto px-1 scrollbar-hide';

/** On the market, sold or rented out; then for sale or for rent. Counts follow the search. */
const PortfolioTabs: React.FC<PortfolioTabsProps> = ({ view, onStatus, onType }) => {
  const { t } = useTranslation('property');
  const names = useStatusNames();
  const { types } = view;
  // Sold and rented are only offered when there are, or a link asks for them.
  const tabs = view.tabs.filter(({ status, isEmpty }) => status === 'active' || !isEmpty || status === view.status);
  const chips: { type: PortfolioType; label: string }[] = [
    { type: 'all', label: t('property:portfolio.all', 'All') },
    { type: 'sale', label: t('property:forSale', 'For Sale') },
    { type: 'rent', label: t('property:forRent', 'For Rent') },
  ];

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
      <div role="group" aria-label={t('property:portfolio.statusLabel', 'Status')} className="rounded-xl bg-slate-100 p-1 lg:w-auto">
        <div className={ROW}>
          {tabs.map(({ status, count }) => {
            const isOn = status === view.status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={isOn}
                onClick={() => onStatus(status)}
                // On a phone the count goes under the name, so all three tabs fit without scrolling.
                className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-center text-sm font-medium leading-tight transition-colors sm:flex-row sm:gap-2 sm:whitespace-nowrap sm:px-4 sm:py-0 ${isOn ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <span aria-hidden="true" className={`hidden h-2 w-2 flex-shrink-0 rounded-full sm:block ${isOn ? TONES[status].dot : 'bg-slate-300'}`} />
                {names[status]}
                <span className={`rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${isOn ? TONES[status].count : 'bg-slate-200 text-slate-600'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>
      {types && (
        <div role="group" aria-label={t('property:details.listingType', 'Listing')} className={`${ROW} gap-2`}>
          {chips.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              aria-pressed={type === view.type}
              onClick={() => onType(type)}
              className={`flex min-h-11 flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${type === view.type ? CHIP_ON[type] : CHIP_OFF[type]}`}
            >
              {type !== 'all' && <ListingTypePicture type={type} className="h-4 w-4 flex-shrink-0" />}
              {label} ({types[type]})
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default PortfolioTabs;
