import { useState } from 'react';
import { renderHook, act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { initialFilters, type Filters } from '@/types';
import { useSearchUrlSync } from '../presentation/hooks/useSearchUrlSync';

const useHarness = (start: Filters) => {
    const [filters, setFilters] = useState(start);
    useSearchUrlSync(filters, setFilters);
    return { filters, setFilters };
};

describe('useSearchUrlSync', () => {
    afterEach(() => window.history.replaceState(null, '', '/'));

    it('applies the filters in the URL and leaves the URL alone', () => {
        window.history.replaceState(null, '', '/en/search?beds=5');
        const { result } = renderHook(() => useHarness(initialFilters));
        expect(result.current.filters.beds).toBe(5);
        expect(window.location.search).toBe('?beds=5');
    });

    it('writes later filter changes into the URL', () => {
        window.history.replaceState(null, '', '/en/search');
        const { result } = renderHook(() => useHarness(initialFilters));
        act(() => result.current.setFilters({ ...initialFilters, beds: 2 }));
        expect(window.location.search).toBe('?beds=2');
        act(() => result.current.setFilters(initialFilters));
        expect(window.location.search).toBe('');
    });

    it('keeps chosen filters on a bare /search and shows them in the URL', () => {
        window.history.replaceState(null, '', '/en/search');
        renderHook(() => useHarness({ ...initialFilters, baths: 2 }));
        expect(window.location.search).toBe('?baths=2');
    });
});
