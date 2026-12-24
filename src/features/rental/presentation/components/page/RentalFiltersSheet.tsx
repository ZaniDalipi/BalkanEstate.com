import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/shared/components/ui/liquid-glass-button';
import { XMarkIcon } from '@/src/shared/icons';
import RentalFilters from '../RentalFilters';
import type { RentalSearchState } from './rentalPageTypes';

interface RentalFiltersSheetProps {
    search: RentalSearchState;
    onClose: () => void;
}

/** The full-screen filter sheet on phones and tablets. */
const RentalFiltersSheet: React.FC<RentalFiltersSheetProps> = ({ search, onClose }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const { localFilters, handleLocalFilterChange, applySheet, handleResetFilters, handleSaveSearch, isSaving } = search;

    return (
        <>
            {/* Mobile Filters Modal */}
                <div className="fixed inset-0 z-[1100] flex flex-col">
                    {/* z-[1100]: a full-screen sheet, so above the sidebar rail (50) and the floating header (1001); below the menu drawer (1300) and dialogs (5000+). */}
                    <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
                    <div className="relative w-full h-full flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div className="relative w-full sm:max-w-md sm:rounded-xl rounded-t-xl max-h-[85vh] overflow-y-auto glass-scrollbar glass-panel" onClick={e => e.stopPropagation()}>
                            <div className="sticky top-0 z-10 px-4 py-3 flex items-center justify-between" style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                                <h2 className="text-lg font-bold text-gray-900">{t('rental:filters.title')}</h2>
                                <Button variant="glass" size="icon" onClick={onClose} className="rounded-xl" aria-label={t('common:aria.closeFilters')}>
                                    <XMarkIcon className="w-5 h-5 text-gray-500" />
                                </Button>
                            </div>
                            <RentalFilters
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

        </>
    );
};

export default RentalFiltersSheet;
