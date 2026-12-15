import React from 'react';
import { useTranslation } from 'react-i18next';
import CollapsibleFilterPanel from '@/src/shared/components/CollapsibleFilterPanel';
import { Button } from '@/components/ui/liquid-glass-button';
import RentalFilters from '../RentalFilters';
import type { RentalSearchState } from './rentalPageTypes';

interface RentalDesktopFiltersProps {
    search: RentalSearchState;
    tuckListChrome: boolean;
    isDesktopFiltersCollapsed: boolean;
    onToggleDesktopFilters: () => void;
}

/** The desktop filter panel (folding) and its actions, which stay outside the fold. */
const RentalDesktopFilters: React.FC<RentalDesktopFiltersProps> = ({ search, tuckListChrome, isDesktopFiltersCollapsed, onToggleDesktopFilters }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const { isTablet, filters, handleFilterChange, handleSearch, handleResetFilters, handleSaveSearchArea, isSaving } = search;

    return (
        <>
            {/* Desktop Filters */}
            <div className={`hidden ${tuckListChrome || isTablet ? '' : 'lg:block'}`} style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                <CollapsibleFilterPanel
                    id="rental-desktop-filter-panel"
                    collapsed={isDesktopFiltersCollapsed}
                    onToggle={onToggleDesktopFilters}
                >
                    <RentalFilters
                        filters={filters}
                        onFilterChange={handleFilterChange}
                        onSearch={handleSearch}
                        onReset={handleResetFilters}
                        onSaveSearch={handleSaveSearchArea}
                        isSaving={isSaving}
                        compact
                        hideActions
                    />
                </CollapsibleFilterPanel>
                {/* Actions stay outside the folding panel so search is always one click away */}
                <div className="flex items-center justify-end gap-2 px-4 pb-2">
                    <button onClick={handleResetFilters} className="text-[11px] text-gray-400 hover:text-gray-600 py-1.5 transition-colors whitespace-nowrap">
                        {t('rental:filters.reset')}
                    </button>
                    <button
                        onClick={handleSaveSearchArea}
                        disabled={isSaving}
                        className="text-[11px] text-primary hover:text-primary-dark py-1.5 px-2 border border-primary/30 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                    >
                        {isSaving ? t('search:saving', 'Saving...') : t('search:saveSearch', 'Save Search')}
                    </button>
                    <Button variant="cool" size="sm" onClick={() => handleSearch()} className="text-xs font-semibold whitespace-nowrap rounded-xl">
                        {t('rental:filters.search')}
                    </Button>
                </div>
            </div>
        </>
    );
};

export default RentalDesktopFilters;
