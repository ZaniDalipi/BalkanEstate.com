import React from 'react';
import { activeBasicFilterCount } from '../../../domain/filterOptions';
import { useListScrollFold } from '../../hooks/property-list/useListScrollFold';
import AiSearch from '../ai/AiSearch';
import FilterControls from './filters/FilterControls';
import FiltersToggle from './FiltersToggle';
import ResultsGrid from './ResultsGrid';
import ResultsHeader from './ResultsHeader';
import SearchActions from './SearchActions';
import SearchModeSwitch from './SearchModeSwitch';
import type { PropertyListProps } from './propertyListProps';
import type { ResultsPaging } from './resultsPaging';

/**
 * The desktop column: the controls on top (mode switch, folding filter panel
 * or AI search, actions), the results below in their own scroller. On a
 * phone held sideways the manual controls become one toolbar row, the filter
 * panel opening as a full-width row underneath (flex order), and they tuck
 * away while the results scroll down.
 */
const PropertyListDesktop: React.FC<{ props: PropertyListProps; paging: ResultsPaging }> = ({ props, paging }) => {
  const {
    properties, matchCount = properties.length, filters, searchMode, isLoadingProperties = false, outOfArea = null, isAuthenticated = false,
  } = props;
  const fold = useListScrollFold(searchMode);
  const isAi = searchMode === 'ai';
  const isLoading = isLoadingProperties || paging.isSearchFiltering;

  return (
    <div className="flex flex-col h-full bg-transparent">
      <div
        className={`${fold.tuckControls ? 'hidden' : isAi ? 'flex flex-col' : 'flex-shrink-0 landscape:flex landscape:flex-wrap landscape:items-center landscape:gap-x-1.5 landscape:gap-y-1 landscape:px-2 landscape:py-1'} border-b border-neutral-200`}
        style={isAi ? { flex: '1 1 50%', minHeight: 0 } : undefined}
      >
        <div className={`p-4 pb-2 flex-shrink-0 ${isAi ? 'landscape:px-3 landscape:pt-2 landscape:pb-1' : 'landscape:order-1 landscape:p-0'}`}>
          <SearchModeSwitch
            variant="desktop"
            searchMode={searchMode}
            onSearchModeChange={props.onSearchModeChange}
            isAuthenticated={isAuthenticated}
            onOpenAuthModal={props.onOpenAuthModal}
          />
        </div>

        {!isAi && (
          <FiltersToggle isCollapsed={fold.isFiltersCollapsed} activeCount={activeBasicFilterCount(filters)} onToggle={fold.toggleFilters} />
        )}

        {!isAi ? (
          <div
            id="desktop-filter-panel"
            className="relative z-[60] overflow-hidden transition-[max-height,opacity] duration-[600ms] ease-in-out landscape:order-4 landscape:basis-full"
            style={fold.isFiltersCollapsed ? { maxHeight: 0, opacity: 0 } : { maxHeight: '50vh', opacity: 1 }}
          >
            <div className="px-4 pb-4 landscape:px-1 landscape:pb-2 overflow-y-auto" style={{ maxHeight: '50vh' }}>
              <FilterControls filters={filters} onFilterChange={props.onFilterChange} onSearchClick={props.onSearchClick} onSelectSuggestion={props.onSelectSuggestion} />
            </div>
          </div>
        ) : (
          <div className="relative z-[60] flex-grow min-h-0">
            <div className="px-4 pb-4 h-full">
              <AiSearch
                properties={properties}
                onApplyFilters={props.onApplyAiFilters}
                isMobile={false}
                history={props.aiChatHistory}
                onHistoryChange={props.onAiChatHistoryChange}
              />
            </div>
          </div>
        )}

        {!isAi && (
          <SearchActions
            onSearchClick={props.onSearchClick}
            isSearchingLocation={props.isSearchingLocation}
            onResetFilters={props.onResetFilters}
            onSaveSearch={props.onSaveSearch}
            isSaving={props.isSaving}
          />
        )}
      </div>

      <div className="overflow-hidden relative z-0" style={{ flex: isAi ? '1 1 50%' : '1 1 auto', minHeight: isAi ? '40%' : 0 }}>
        {/* data-scroll-container: results scroll in here rather than in the
            document, so this is the element navigation has to reset on a push
            and restore on a back. */}
        <div className="h-full overflow-y-auto overflow-x-hidden" data-scroll-container onScroll={fold.handleListScroll}>
          <ResultsHeader
            variant="desktop"
            count={matchCount}
            filters={filters}
            showScopeNote={!outOfArea}
            isTextRelaxed={props.isTextRelaxed ?? false}
            onSortChange={props.onSortChange}
          />
          <ResultsGrid
            variant="desktop"
            properties={properties}
            matchCount={matchCount}
            isLoading={isLoading}
            visibleCount={paging.visibleCount}
            loadMoreRef={paging.loadMoreRef}
            isLoadingMore={paging.isLoadingMore}
            animateEntrance={paging.animateEntrance}
            query={filters.query}
            outOfArea={outOfArea}
            isQueryUnmatched={props.isQueryUnmatched ?? false}
            fallbackLocation={props.fallbackLocation ?? null}
            onResetFilters={props.onResetFilters}
            onPropertyHover={props.onPropertyHover}
          />
        </div>
      </div>
    </div>
  );
};

export default PropertyListDesktop;
