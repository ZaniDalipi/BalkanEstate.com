import React, { useMemo, useState } from 'react';
import type { SavedSearch } from '@/src/shared/types/models';
import { useAppContext } from '@/src/app/providers/AppContext';
import { canUseSearchAlerts } from '../../domain/searchAlerts';
import type { SavedSearchCounts } from '../../data/savedApi';
import { useSavedSearchActions } from '../hooks/useSavedSearchActions';
import SearchSummary from './accordion/SearchSummary';
import SearchActions from './accordion/SearchActions';
import SavedSearchResults from './results/SavedSearchResults';

interface SavedSearchAccordionProps {
  search: SavedSearch;
  /** Undefined while they are counted, or when that failed. */
  counts: SavedSearchCounts | undefined;
  isCounting: boolean;
}

/**
 * One saved search: its name, counts and actions; opened, it shows the area
 * on a map and the newest homes the server finds for it.
 */
const SavedSearchAccordion: React.FC<SavedSearchAccordionProps> = ({ search, counts, isCounting }) => {
  const { state: { currentUser } } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const actions = useSavedSearchActions(search);
  const canUseAlerts = useMemo(() => canUseSearchAlerts(currentUser), [currentUser]);

  const handleToggle = () => {
    if (!isOpen) window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsOpen(!isOpen);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-neutral-200 overflow-hidden">
      <div className="w-full p-4">
        <div className="flex items-start sm:items-center gap-3">
          <button onClick={handleToggle} aria-expanded={isOpen} className="flex-1 min-w-0">
            <SearchSummary
              name={search.name}
              isRental={search.filters?.listingType === 'rent'}
              rename={actions.rename}
              newCount={counts?.fresh ?? 0}
              count={counts?.total}
              isCounting={isCounting}
              isOpen={isOpen}
            />
          </button>
          <SearchActions actions={actions} canUseAlerts={canUseAlerts} />
        </div>
      </div>

      {isOpen && (
        <div className="p-4 bg-neutral-50/70 border-t border-neutral-200 animate-fade-in">
          <SavedSearchResults search={search} />
        </div>
      )}
    </div>
  );
};

export default SavedSearchAccordion;
