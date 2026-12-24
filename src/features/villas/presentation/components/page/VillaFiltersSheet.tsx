import React from 'react';
import { useTranslation } from 'react-i18next';
import ListingStatusToggle from '@/src/shared/components/ui/ListingStatusToggle';
import { XMarkIcon } from '@/src/shared/icons';
import { NavPicture } from '@/src/shared/illustrations';
import VillaFilters from '../VillaFilters';
import VillaListingModeToggle from '../VillaListingModeToggle';
import type { StatusOptionLabels, VillaSearchState } from './villaPageTypes';

interface VillaFiltersSheetProps {
    search: VillaSearchState;
    activeFilterCount: number;
    statusOptionLabels: StatusOptionLabels;
    onClose: () => void;
}

/** The full-screen filter sheet on phones and tablets, with the market and status toggles folded in. */
const VillaFiltersSheet: React.FC<VillaFiltersSheetProps> = ({ search, activeFilterCount, statusOptionLabels, onClose }) => {
    const { t } = useTranslation(['villas', 'search', 'common']);
    const { localFilters, handleLocalFilterChange, applySheet, handleResetFilters, handleSaveSearch, isSaving } = search;

    return (
        <>
            {/* Mobile Filters Modal */}
                <div className="fixed inset-0 z-[1100] flex flex-col">
                    {/* z-[1100]: a full-screen sheet, so above the sidebar rail (50) and the floating header (1001); below the menu drawer (1300) and dialogs (5000+). */}
                    <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
                    <div className="relative w-full h-full flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div
                            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-lg overflow-hidden max-h-[85vh] flex flex-col"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
                                <div className="flex items-center gap-2">
                                    <NavPicture name="villas" className="w-7 h-7" />
                                    <h2 className="text-base font-bold text-gray-900">
                                        {t('villas:filters.title', 'Villa Filters')}
                                    </h2>
                                    {activeFilterCount > 0 && (
                                        <span
                                            className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                                            style={{ background: 'var(--color-villa-gold-bright)', color: 'var(--color-primary)' }}
                                        >
                                            {activeFilterCount}
                                        </span>
                                    )}
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                                    aria-label={t('common:aria.closeFilters', 'Close filters')}
                                >
                                    <XMarkIcon className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>
                            <div className="overflow-y-auto glass-scrollbar flex-1">
                                {/* Market and status — shown inline in the
                                    results bar on desktop, folded in here on
                                    touch so the list gets the screen. */}
                                <div className="px-4 pt-4 space-y-3">
                                    <VillaListingModeToggle
                                        mode={localFilters.listingType}
                                        onChange={(mode) => handleLocalFilterChange('listingType', mode)}
                                        className="w-full"
                                    />
                                    <ListingStatusToggle
                                        value={localFilters.saleStatus}
                                        onChange={(value) => handleLocalFilterChange('saleStatus', value)}
                                        label={t('villas:filters.status', 'Show')}
                                        optionLabels={statusOptionLabels}
                                    />
                                </div>
                                <VillaFilters
                                    filters={localFilters}
                                    onFilterChange={handleLocalFilterChange}
                                    onSearch={applySheet}
                                    onReset={handleResetFilters}
                                    onSaveSearch={handleSaveSearch}
                                    isSaving={isSaving}
                                />
                            </div>
                        </div>
                    </div>
                </div>

        </>
    );
};

export default VillaFiltersSheet;
