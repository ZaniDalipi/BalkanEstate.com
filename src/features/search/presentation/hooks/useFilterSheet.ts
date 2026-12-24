import { useCallback, useEffect, useState } from 'react';
import type { Filters } from '@/src/shared/types/models';
import { applyFilterChange } from '@/src/shared/property/bedroomFilter';

/** The phone filter sheet's choices: a draft that starts from the search and counts only once applied. */
export function useFilterSheet(isOpen: boolean, filters: Filters) {
    const [localFilters, setLocalFilters] = useState(filters);
    useEffect(() => {
        if (isOpen) setLocalFilters(filters);
    }, [isOpen, filters]);

    const handleLocalFilterChange = useCallback(<K extends keyof Filters>(name: K, value: Filters[K]) => {
        setLocalFilters((current) => applyFilterChange(current, name, value));
    }, []);
    return { localFilters, setLocalFilters, handleLocalFilterChange };
}
