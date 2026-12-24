import React from 'react';
import type { Filters } from '@/src/shared/types/models';
import { useRentalFilterFields, type RentalFilterChange } from '../hooks/useRentalFilterFields';
import RentalFiltersCompact from './filters/RentalFiltersCompact';
import RentalFiltersFull from './filters/RentalFiltersFull';

interface RentalFiltersProps {
    filters: Filters;
    onFilterChange: RentalFilterChange;
    onSearch: () => void;
    onReset: () => void;
    onSaveSearch?: () => void;
    isSaving?: boolean;
    /** Desktop panel instead of the phone sheet. */
    compact?: boolean;
    /** Leave out Reset / Save / Search — the page renders them outside a folding panel. */
    hideActions?: boolean;
}

const RentalFilters: React.FC<RentalFiltersProps> = ({ filters, onFilterChange, onSearch, onReset, onSaveSearch, isSaving, compact, hideActions }) => {
    const f = useRentalFilterFields(filters, onFilterChange);
    return compact
        ? <RentalFiltersCompact f={f} onSearch={onSearch} onReset={onReset} onSaveSearch={onSaveSearch} isSaving={isSaving} hideActions={hideActions} />
        : <RentalFiltersFull f={f} onSearch={onSearch} onReset={onReset} onSaveSearch={onSaveSearch} isSaving={isSaving} />;
};

export default RentalFilters;
