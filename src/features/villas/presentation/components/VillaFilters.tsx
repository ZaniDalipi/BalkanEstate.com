import React from 'react';
import type { Filters } from '@/src/shared/types/models';
import { useVillaFilterControls, type VillaFilterChange } from '../hooks/filters/useVillaFilterControls';
import VillaFiltersCompact from './filters/VillaFiltersCompact';
import VillaFiltersFull from './filters/VillaFiltersFull';

interface VillaFiltersProps {
    filters: Filters;
    onFilterChange: VillaFilterChange;
    onSearch: () => void;
    onReset: () => void;
    onSaveSearch?: () => void;
    isSaving?: boolean;
    /** Desktop row instead of the phone sheet. */
    compact?: boolean;
    /** Leave out Reset / Save — the page renders them outside a folding panel. */
    hideActions?: boolean;
}

const VillaFilters: React.FC<VillaFiltersProps> = ({
    filters, onFilterChange, onSearch, onReset, onSaveSearch, isSaving, compact, hideActions,
}) => {
    const c = useVillaFilterControls(filters, onFilterChange);
    return compact
        ? <VillaFiltersCompact c={c} onReset={onReset} onSaveSearch={onSaveSearch} isSaving={isSaving} hideActions={hideActions} />
        : <VillaFiltersFull c={c} onSearch={onSearch} onReset={onReset} onSaveSearch={onSaveSearch} isSaving={isSaving} />;
};

export default VillaFilters;
