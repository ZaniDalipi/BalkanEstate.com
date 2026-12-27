import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PortfolioStatus, PortfolioView } from '../../domain/portfolioView';
import type { PortfolioChange } from '../hooks/usePortfolioParams';
import { useStatusNames } from '../hooks/useStatusNames';

const BUTTON = 'min-h-11 rounded-xl border-2 border-primary px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white';

/** The listings could not be loaded. */
export const PortfolioFailed: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const { t } = useTranslation('property');
  return (
    <div role="alert" className="rounded-2xl bg-red-50 px-4 py-12 text-center">
      <SoftIcon name="warning" className="mx-auto mb-4 block h-14 w-14" />
      <p className="mb-4 font-medium text-red-900">{t('property:portfolio.failed', 'These properties could not be loaded.')}</p>
      <button type="button" onClick={onRetry} className={BUTTON}>{t('property:portfolio.retry', 'Try again')}</button>
    </div>
  );
};

interface PortfolioEmptyProps {
  view: Pick<PortfolioView, 'type' | 'types' | 'elsewhere'>;
  searching: boolean;
  filtering: boolean;
  onClearSearch: () => void;
  onClearFilters: () => void;
  onChange: (change: PortfolioChange) => void;
}

/** Nothing to list here: why, and where there is something. */
export const PortfolioEmpty: React.FC<PortfolioEmptyProps> = ({ view, searching, filtering, onClearSearch, onClearFilters, onChange }) => {
  const { t } = useTranslation(['property', 'search']);
  const names = useStatusNames();
  const inTab = (status: PortfolioStatus, count: number) =>
    `${names[status]} (${count})`;

  return (
    <div className="rounded-2xl bg-gray-50 px-4 py-12 text-center">
      <SoftIcon name={searching || filtering ? 'search' : 'home'} className="mx-auto mb-4 block h-14 w-14" />
      <p className="font-medium text-gray-900">
        {searching || filtering ? t('property:portfolio.noMatches', 'No properties match your search') : t('property:portfolio.noListings', 'No listings available')}
      </p>
      {searching && (
        <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
          {t('property:portfolio.noMatchesHint', 'Try a city, a property type, a feature, “2 bedrooms” or “under 100k”.')}
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {view.type !== 'all' && Boolean(view.types?.all) && (
          <button type="button" onClick={() => onChange({ type: null })} className={BUTTON}>
            {t('property:portfolio.all', 'All')} ({view.types?.all})
          </button>
        )}
        {view.elsewhere.map(({ status, count }) => (
          <button key={status} type="button" onClick={() => onChange({ status, type: null })} className={BUTTON}>{inTab(status, count)}</button>
        ))}
        {filtering && <button type="button" onClick={onClearFilters} className={BUTTON}>{t('search:filters.resetFilters', 'Reset Filters')}</button>}
        {searching && <button type="button" onClick={onClearSearch} className={BUTTON}>{t('property:portfolio.clearSearch', 'Clear search')}</button>}
      </div>
    </div>
  );
};
