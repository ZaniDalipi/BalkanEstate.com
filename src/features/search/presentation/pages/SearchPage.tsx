import React from 'react';
import type { ChatMessage } from '@/src/shared/types/models';
import Toast from '@/src/shared/components/classic/Toast';
import { useSearchPage } from '../hooks/useSearchPage';
import { useSearchPanels } from '../hooks/search-page/useSearchPanels';
import { useSearchPanelProps } from '../hooks/search-page/useSearchPanelProps';
import SearchLocationBar from '../components/SearchLocationBar';
import AiChatModal from '../components/page/AiChatModal';
import DrawHint from '../components/page/DrawHint';
import FiltersSheet from '../components/page/FiltersSheet';
import FloatingSearchBar from '../components/page/FloatingSearchBar';
import SearchListPanel from '../components/page/SearchListPanel';
import SearchMapPanel from '../components/page/SearchMapPanel';
import SearchSeo, { SearchProgressBar } from '../components/page/SearchSeo';
import ViewToggle from '../components/page/ViewToggle';
import QuickFilterBar from '../components/quickFilters/QuickFilterBar';
import { SALE_QUICK_TYPES } from '../../domain/quickFilters/quickFilterTypes';

interface SearchPageProps {
  onToggleSidebar: () => void;
}

/**
 * The search page: results and map side by side at lg+ (Zillow-style), one
 * at a time with a List / Map switch on phones and tablets.
 */
const SearchPage: React.FC<SearchPageProps> = ({ onToggleSidebar }) => {
  const s = useSearchPage();
  const { t, filters, updateSearchPageState, isMobile, isTablet, isFiltersOpen, toast, setToast } = s;
  const panels = useSearchPanels({ isMobile, isTablet, mobileView: s.mobileView, filters });
  const { mapProps, propertyListProps } = useSearchPanelProps(s, panels.listMemory);
  const isSheetDevice = isMobile || isTablet;
  const closeFilters = () => updateSearchPageState({ isFiltersOpen: false });

  // Say why the page reopened on the list instead of leaving it a mystery.
  const recoveredMessage = t('search:ui.searchPage.recoveredFromCrash', 'The page restarted to free memory. The map loads when you tap Map.');
  React.useEffect(() => {
    if (panels.recovered && panels.showViewToggle) setToast({ show: true, message: recoveredMessage, type: 'success' });
    // Once, when the recovered page first shows: not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panels.recovered]);

  const locationBar = (
    <SearchLocationBar
      filters={filters}
      properties={s.properties}
      near={s.mapCentre}
      onFilterChange={s.handleFilterChange}
      onSearch={s.handleSearch}
      onSelectSuggestion={s.handleSelectSuggestion}
      variant="mobile"
    />
  );

  return (
    <div className={`relative flex h-full w-full flex-col lg:flex-row ${isSheetDevice && isFiltersOpen ? 'overflow-hidden' : ''}`}>
      {s.isLoadingProperties && <SearchProgressBar />}
      <SearchSeo title={s.seoTitle} description={s.seoDescription} listProperties={s.listProperties} />

      <div className="absolute inset-0 z-0 bg-neutral-50"></div>
      <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, show: false })} />
      <AiChatModal
        isOpen={s.isAiChatModalOpen}
        onClose={() => updateSearchPageState({ isAiChatModalOpen: false })}
        properties={s.properties}
        onApplyFilters={s.handleApplyAiFilters}
        history={s.aiChatHistory}
        onHistoryChange={(newHistory: ChatMessage[]) => updateSearchPageState({ aiChatHistory: newHistory })}
      />

      <div className={`flex h-full w-full flex-col lg:flex-row transition-all duration-300 relative ${isSheetDevice && isFiltersOpen ? 'blur-sm pointer-events-none' : ''}`}>
        <SearchListPanel
          panelRef={panels.listMemory.panelRef}
          showSplitView={panels.showSplitView}
          collapsed={panels.listCollapse.collapsed}
          shown={!panels.showViewToggle || panels.shownView === 'list'}
          settled={panels.listReleased}
          mount={panels.mountList}
          pending={panels.listPending}
          t={t}
          filters={filters}
          properties={s.properties}
          near={s.mapCentre}
          onFilterChange={s.handleFilterChange}
          onSearch={s.handleSearch}
          onSelectSuggestion={s.handleSelectSuggestion}
          propertyListProps={propertyListProps}
          isSearchError={s.isSearchError}
          onRetry={() => void s.retrySearch()}
        />

        <SearchMapPanel
          showSplitView={panels.showSplitView}
          collapsed={panels.listCollapse.collapsed}
          shown={!panels.showViewToggle || panels.shownView === 'map'}
          mount={panels.mountMap}
          pending={panels.mapPending}
          mapProps={mapProps}
          isLoading={s.isLoadingProperties}
          dockSearch={locationBar}
          dockExtras={<QuickFilterBar filters={filters} onFiltersChange={s.handleFiltersPatch} onResetAll={s.handleResetFilters} resultCount={s.isLoadingProperties ? null : s.matchCount} propertyTypes={SALE_QUICK_TYPES} />}
          onReset={s.handleResetFilters}
          onToggleCollapse={panels.listCollapse.toggle}
          listCount={s.matchCount}
        >
          {s.showDrawHint && !s.isDrawing && !s.drawnBounds && <DrawHint onDismiss={() => s.setShowDrawHint(false)} />}
        </SearchMapPanel>

        {panels.showViewToggle && !isFiltersOpen && (
          <>
            {/* Phones only: tablets have the search header in the list instead. */}
            {isMobile && (
              <FloatingSearchBar
                onToggleSidebar={onToggleSidebar}
                onOpenFilters={() => updateSearchPageState({ isFiltersOpen: true })}
                currentUser={s.currentUser}
                isAuthenticated={s.isAuthenticated}
              >
                {locationBar}
              </FloatingSearchBar>
            )}
            <ViewToggle
              view={panels.shownView}
              showMapHint={s.showMapHint}
              onChange={(view) => {
                panels.beginSwitch();
                updateSearchPageState({ mobileView: view });
                if (view === 'map') s.setShowMapHint(false);
              }}
            />
          </>
        )}
      </div>

      {isSheetDevice && isFiltersOpen && (
        <FiltersSheet
          onClose={closeFilters}
          propertyListProps={propertyListProps}
          localFilters={s.localFilters}
          onLocalFilterChange={s.handleLocalFilterChange}
          onReset={s.handleResetFilters}
          onSave={s.handleSaveSearch}
          isSaving={s.isSaving}
          onApply={s.handleApplyFiltersFromModal}
          searchMode={s.searchMode}
          t={t}
        />
      )}
    </div>
  );
};

export default SearchPage;
