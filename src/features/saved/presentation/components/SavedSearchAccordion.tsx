import React, { useMemo, useState } from 'react';
import type { SavedSearch } from '@/types';
import { useAppContext } from '@/context/AppContext';
import { areaView } from '../../domain/searchArea';
import { canUseSearchAlerts } from '../../domain/searchAlerts';
import { useMarkSavedSearchSeen } from '../hooks/useSavedSearches';
import { useSavedSearchActions } from '../hooks/useSavedSearchActions';
import { useSearchMatches } from '../hooks/useSearchMatches';
import SearchSummary from './accordion/SearchSummary';
import SearchActions from './accordion/SearchActions';
import SearchResults from './accordion/SearchResults';

interface SavedSearchAccordionProps {
  search: SavedSearch;
  onOpen: () => void;
}

/**
 * One saved search: its name, counts and actions; opened, it shows the area
 * on a map and the homes it finds, and records which of them were seen.
 */
const SavedSearchAccordion: React.FC<SavedSearchAccordionProps> = ({ search, onOpen }) => {
  const { state } = useAppContext();
  const { isLoadingProperties, properties, currentUser } = state;
  const [isOpen, setIsOpen] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{ center: [number, number]; zoom: number } | null>(null);
  const markSeen = useMarkSavedSearchSeen();
  const actions = useSavedSearchActions(search);
  const { area, mapBounds, matching, newCount } = useSearchMatches(search, properties);
  const canUseAlerts = useMemo(() => canUseSearchAlerts(currentUser), [currentUser]);

  const handleToggle = async () => {
    if (!isOpen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      // Opening marks every matching home as seen.
      await markSeen(search.id, matching.map(p => p.id));
      onOpen();
      if (area) setFlyTarget(areaView(area));
    }
    setIsOpen(!isOpen);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-neutral-200 overflow-hidden">
      <div className="w-full p-4">
        <div className="flex items-start sm:items-center gap-3">
          <button onClick={handleToggle} className="flex-1 min-w-0">
            <SearchSummary
              name={search.name}
              isRental={search.filters?.listingType === 'rent'}
              rename={actions.rename}
              newCount={newCount}
              count={isLoadingProperties || properties.length === 0 ? null : matching.length}
              isOpen={isOpen}
            />
          </button>
          <SearchActions actions={actions} canUseAlerts={canUseAlerts} />
        </div>
      </div>

      {isOpen && (
        <SearchResults
          matching={matching}
          mapBounds={mapBounds}
          flyTarget={flyTarget}
          onFlyComplete={() => setFlyTarget(null)}
          isLoading={isLoadingProperties}
        />
      )}
    </div>
  );
};

export default SavedSearchAccordion;
