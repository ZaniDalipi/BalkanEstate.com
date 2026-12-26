import React from 'react';
import { useTranslation } from 'react-i18next';
import PropertyCard from '@/src/features/property-details/components/PropertyCard';
import PropertyCardSkeleton from '@/src/features/property-details/components/PropertyCardSkeleton';
import ListingPager from '@/src/shared/components/ui/ListingPager';
import { SoftIcon } from '@/src/shared/illustrations';
import type { useAgencyListings } from '../../hooks/useAgencyListings';

interface ListingResultsProps {
  found: ReturnType<typeof useAgencyListings>;
  /** How many cards the page being loaded is expected to hold. */
  expected: number;
  /** What to say when there is nothing to show. */
  empty: { title: string; hint: string };
  onPage: (page: number) => void;
}

const GRID = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5';
const ACTION = 'mt-4 min-h-11 px-5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50';

/** One page of cards and the pager, or what stands in for them. */
const ListingResults: React.FC<ListingResultsProps> = ({ found, expected, empty, onPage }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { listings, pagination, isLoading } = found;

  if (found.isError && !isLoading) {
    return (
      <div role="alert" className="py-16 text-center">
        <p className="text-slate-600">{t('common:errors.genericError', 'An error occurred. Please try again later.')}</p>
        <button type="button" onClick={found.retry} className={ACTION}>{t('common:retry', 'Retry')}</button>
      </div>
    );
  }
  if (!isLoading && listings.length === 0) {
    return (
      <div role="status" className="py-16 text-center">
        <SoftIcon name="home" className="w-16 h-16 mx-auto mb-4" />
        <p className="text-slate-500 font-medium">{empty.title}</p>
        <p className="text-sm text-slate-400 mt-1">{empty.hint}</p>
      </div>
    );
  }
  return (
    <>
      <p role="status" className="mb-4 min-h-5 text-sm text-slate-500">
        {!isLoading && pagination && t('agents:profilePage.listingsTab.showingRange', {
          from: (pagination.page - 1) * pagination.limit + 1,
          to: (pagination.page - 1) * pagination.limit + listings.length,
          total: pagination.total,
          defaultValue: 'Showing {{from}}–{{to}} of {{total}}',
        })}
      </p>
      {isLoading ? (
        <div className={GRID} aria-hidden="true" data-testid="listings-loading">
          {Array.from({ length: expected }, (_, i) => <PropertyCardSkeleton key={i} index={Math.min(i, 5)} />)}
        </div>
      ) : (
        <div className={`${GRID} animate-fade-in motion-reduce:animate-none`}>
          {listings.map((property) => <PropertyCard key={property.id} property={property} />)}
        </div>
      )}
      {pagination && <ListingPager page={pagination.page} pages={pagination.pages} onPage={onPage} />}
    </>
  );
};

export default ListingResults;
