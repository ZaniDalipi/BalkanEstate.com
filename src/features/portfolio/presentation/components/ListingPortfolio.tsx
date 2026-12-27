import React, { useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/types';
import PropertyCard from '@/src/features/property-details/components/PropertyCard';
import PropertyCardSkeleton from '@/src/features/property-details/components/PropertyCardSkeleton';
import { useSearchBox } from '@/src/shared/hooks/useSearchBox';
import { NO_FILTERS } from '../../domain/portfolioFilters';
import { usePortfolio } from '../hooks/usePortfolio';
import PortfolioFinder from './PortfolioFinder';
import { PortfolioEmpty, PortfolioFailed } from './PortfolioNotice';
import PortfolioPager from './PortfolioPager';
import PortfolioSortSelect from './PortfolioSortSelect';
import PortfolioTabs from './PortfolioTabs';

/** Whole rows on every screen the grid is drawn for. */
const LAYOUTS = {
  three: { perPage: 12, grid: 'grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3', wide: false },
  two: { perPage: 6, grid: 'grid grid-cols-1 gap-5 sm:grid-cols-2 md:gap-6 lg:gap-8', wide: true },
};

interface ListingPortfolioProps {
  /** Everything the agency or agent has: on the market, sold and rented out. */
  listings: readonly Property[];
  /** Cards side by side on a wide screen. */
  columns: keyof typeof LAYOUTS;
  loading: boolean;
  failed?: boolean;
  onRetry?: () => void;
}

/** One agency's or agent's listings: searched, narrowed and paged in place, with the link remembering where. */
const ListingPortfolio: React.FC<ListingPortfolioProps> = ({ listings, columns, loading, failed = false, onRetry }) => {
  const { t } = useTranslation('property');
  const { perPage, grid, wide } = LAYOUTS[columns];
  const { params, change, goTo, options, view, refreshing, filtering } = usePortfolio(listings, perPage);
  const box = useSearchBox(params.q, (text) => change({ q: text || null }));
  const still = useReducedMotion();
  const top = useRef<HTMLDivElement>(null);

  if (failed && listings.length === 0 && onRetry) return <PortfolioFailed onRetry={onRetry} />;

  const waiting = loading || refreshing;
  const searching = params.q.trim() !== '';
  const toTop = () => top.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  const turnTo = (page: number) => {
    goTo(page);
    // The next page starts at the first card, not where the last one ended.
    toTop();
  };

  return (
    <div className="space-y-4">
      {(loading || listings.length > 0) && (
        <PortfolioFinder search={box} filters={params} options={options} total={view.total} onFilter={change} onDone={toTop} />
      )}
      {!loading && listings.length > 0 && (
        <PortfolioTabs view={view} onStatus={(status) => change({ status })} onType={(type) => change({ type })} />
      )}
      <div ref={top} className="scroll-mt-28">
        <div className="mb-3 flex flex-col gap-2 sm:min-h-11 sm:flex-row sm:items-center sm:justify-between">
          <p role="status" className="min-h-5 text-sm text-gray-500">
            {!waiting && view.total > 0 && t('property:portfolio.showingRange', {
              from: view.firstIndex + 1, to: view.firstIndex + view.items.length, total: view.total, defaultValue: 'Showing {{from}}–{{to}} of {{total}}',
            })}
          </p>
          {!loading && listings.length > 1 && <PortfolioSortSelect sort={params.sort} onChange={(sort) => change({ sort })} />}
        </div>
        {waiting ? (
          <div className={grid} data-testid="portfolio-skeleton">
            {Array.from({ length: loading ? perPage / 2 : Math.max(1, view.items.length) }, (_, i) => <PropertyCardSkeleton key={i} index={i % 3} />)}
          </div>
        ) : view.total === 0 ? (
          <PortfolioEmpty
            view={view}
            searching={searching}
            filtering={filtering}
            onClearSearch={() => box.submit('')}
            onClearFilters={() => change(NO_FILTERS)}
            onChange={change}
          />
        ) : (
          <div className={`${grid} motion-safe:animate-fade-in`}>
            {view.items.map((property) => <PropertyCard key={property.id} property={property} wide={wide} />)}
          </div>
        )}
      </div>
      {!loading && <PortfolioPager page={view.page} totalPages={view.totalPages} onPage={turnTo} />}
    </div>
  );
};

export default ListingPortfolio;
