import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import ListingCardsSkeleton from '@/src/shared/components/property/ListingCardsSkeleton';
import { PropertyCard } from '@/src/features/property-details';
import { openSavedSearch } from '@/src/features/search';
import type { SavedSearch } from '@/src/shared/types/models';
import { savedKeys } from '../../../data/savedKeys';
import { useMarkSavedSearchSeen } from '../../hooks/useSavedSearches';
import { useSavedSearchListings } from '../../hooks/useSavedSearchResults';
import SavedSearchMap from './SavedSearchMap';

const BUTTON = 'min-h-11 rounded-xl px-5 py-2 font-medium transition-colors';

/** An opened saved search: its newest listings, and the way to all of them on the search page. */
const SavedSearchResults: React.FC<{ search: SavedSearch }> = ({ search }) => {
  const { t } = useTranslation(['saved']);
  const queryClient = useQueryClient();
  const updateSavedSearchAccessTime = useMarkSavedSearchSeen();
  const { data, isPending, isError, refetch } = useSavedSearchListings(search.id);
  const isMarked = useRef(false);

  // Seen once shown: no longer new here, and left out of the next digest.
  useEffect(() => {
    if (!data || isMarked.current) return;
    isMarked.current = true;
    updateSavedSearchAccessTime(search.id, data.listings.map((listing) => listing.id))
      .then(() => queryClient.invalidateQueries({ queryKey: savedKeys.searchCounts() }))
      // They simply stay marked as new until next time.
      .catch(() => {});
  }, [data, search.id, updateSavedSearchAccessTime, queryClient]);

  if (isPending) return <ListingCardsSkeleton count={4} />;
  if (isError) {
    return (
      <div role="alert" className="py-4 text-center text-neutral-600">
        <p>{t('accordion.loadFailed', "We couldn't load the listings of this search.")}</p>
        <button type="button" onClick={() => void refetch()} className={`mt-3 border border-neutral-300 hover:bg-neutral-100 ${BUTTON}`}>
          {t('accordion.tryAgain', 'Try again')}
        </button>
      </div>
    );
  }

  const { listings, total } = data;
  return (
    <div className="animate-fade-in motion-reduce:animate-none">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-600">
          {total > listings.length && t('accordion.showing', 'Showing {{shown}} of {{total}}', { shown: listings.length, total })}
        </p>
        <button type="button" onClick={() => openSavedSearch(search)} className={`bg-primary text-white hover:bg-primary-dark ${BUTTON}`}>
          {t('accordion.openSearch', 'Open this search')}
        </button>
      </div>
      <SavedSearchMap drawnBoundsJSON={search.drawnBoundsJSON} listings={listings} />
      {listings.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => <PropertyCard key={listing.id} property={listing} />)}
        </div>
      ) : (
        <p className="py-4 text-center text-neutral-500">{t('accordion.noProperties')}</p>
      )}
    </div>
  );
};

export default SavedSearchResults;
