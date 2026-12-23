import React from 'react';
import AiSearch from '../ai/AiSearch';
import FilterControls from './filters/FilterControls';
import ResultsGrid from './ResultsGrid';
import ResultsHeader from './ResultsHeader';
import SearchModeSwitch from './SearchModeSwitch';
import type { PropertyListProps } from './propertyListProps';
import type { ResultsPaging } from './resultsPaging';

/**
 * The phone layout: in the filter sheet (`showFilters`) the mode switch and
 * the form or AI search; over the map (`showList`) the results. Placeholders
 * here wait for the fetch only, not the filter refresh.
 */
const PropertyListPhone: React.FC<{ props: PropertyListProps; paging: ResultsPaging }> = ({ props, paging }) => {
  const { properties, matchCount = properties.length, filters, searchMode, showFilters, showList, outOfArea = null } = props;
  return (
    // The 70px clears the phone's floating search bar over the results. Inside
    // the filter sheet (no list) there is no such bar, only the sheet's own header.
    <div className="flex flex-col bg-white h-full" style={showList ? { paddingTop: 'calc(env(safe-area-inset-top, 0px) + 70px)' } : undefined}>
      {showFilters && (
        <div className="p-4 landscape:px-3 landscape:py-1.5 flex-shrink-0">
          <SearchModeSwitch
            variant="phone"
            searchMode={searchMode}
            onSearchModeChange={props.onSearchModeChange}
            isAuthenticated={props.isAuthenticated ?? false}
            onOpenAuthModal={props.onOpenAuthModal}
          />
        </div>
      )}

      {searchMode === 'ai' && showFilters ? (
        <div className="flex-grow min-h-0">
          <AiSearch
            properties={properties}
            onApplyFilters={props.onApplyAiFilters}
            isMobile={props.isMobile}
            history={props.aiChatHistory}
            onHistoryChange={props.onAiChatHistoryChange}
          />
        </div>
      ) : (
        <>
          {showFilters && (
            <div className="p-4 flex-shrink-0 relative z-[60]">
              <FilterControls filters={filters} onFilterChange={props.onFilterChange} onSearchClick={props.onSearchClick} onSelectSuggestion={props.onSelectSuggestion} />
            </div>
          )}

          {showList && (
            <div className="flex-grow min-h-0 overflow-y-auto relative z-0" data-scroll-container>
              <ResultsHeader
                variant="phone"
                count={matchCount}
                filters={filters}
                showScopeNote={!outOfArea}
                isTextRelaxed={props.isTextRelaxed ?? false}
                onSortChange={props.onSortChange}
              />
              <ResultsGrid
                variant="phone"
                properties={properties}
                matchCount={matchCount}
                isLoading={props.isLoadingProperties ?? false}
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
          )}
        </>
      )}
    </div>
  );
};

export default PropertyListPhone;
