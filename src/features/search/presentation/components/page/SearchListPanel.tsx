import React from 'react';
import type { TFunction } from 'i18next';
import type { Filters, Property } from '@/src/shared/types/models';
import type { Coordinates } from '@/shared/geo';
import type { Suggestion } from '../../../domain/suggestion';
import { SEARCH_LIST_PANEL_ID, splitListPanelClass } from '@/src/shared/search/listCollapse';
import PropertyList, { type PropertyListProps } from '../results/PropertyList';
import ListPendingSkeleton from '../ListPendingSkeleton';
import PanelFadeIn from '../PanelFadeIn';
import SearchErrorNotice from '../SearchErrorNotice';
import SearchHeader from '../SearchHeader';

/**
 * The results panel: a full-width layer that slides on phones and tablets,
 * the left side in split view. While the map is let go before it is built,
 * it shows the cards' shape rather than a blank panel.
 */
const SearchListPanel: React.FC<{
  panelRef: React.Ref<HTMLDivElement>;
  showSplitView: boolean;
  collapsed: boolean;
  shown: boolean;
  settled: boolean;
  mount: boolean;
  pending: boolean;
  t: TFunction;
  filters: Filters;
  properties: Property[];
  near: Coordinates | null;
  onFilterChange: PropertyListProps['onFilterChange'];
  onSearch: (query?: string) => void;
  onSelectSuggestion: (suggestion: Suggestion) => void;
  propertyListProps: PropertyListProps;
  /** The search failed: say so above the list, with a retry. */
  isSearchError: boolean;
  onRetry: () => void;
}> = (p) => (
  <div
    ref={p.panelRef}
    id={SEARCH_LIST_PANEL_ID}
    className={`absolute inset-0 z-10 h-full w-full bg-white flex flex-col ${splitListPanelClass(p.showSplitView, p.collapsed)} search-list-panel lg:border-r lg:border-neutral-200 landscape:absolute landscape:w-full landscape:border-r-0`}
    data-shown={p.shown}
    data-settled={p.settled}
  >
    {p.mount && (
      <PanelFadeIn>
        {p.propertyListProps.searchMode !== 'ai' && (
          <SearchHeader
            t={p.t as unknown as React.ComponentProps<typeof SearchHeader>['t']}
            filters={p.filters}
            properties={p.properties}
            near={p.near}
            onFilterChange={p.onFilterChange}
            onSearch={p.onSearch}
            onSelectSuggestion={p.onSelectSuggestion}
          />
        )}
        {p.isSearchError && <SearchErrorNotice onRetry={p.onRetry} />}
        <PropertyList {...p.propertyListProps} />
      </PanelFadeIn>
    )}
    {p.pending && <ListPendingSkeleton />}
  </div>
);

export default SearchListPanel;
