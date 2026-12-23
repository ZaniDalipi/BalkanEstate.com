import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { replaceQueryString } from '@/src/app/router/navigation';
import { initialFilters } from '@/src/shared/types/property.types';
import { useSearchCriteria } from '../presentation/hooks/useSearchCriteria';

const open = (searchParams: string) => {
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
    const { result } = renderHook(() => useSearchCriteria(), {
        wrapper: withNuqsTestingAdapter({ searchParams, onUrlUpdate, hasMemory: true }),
    });
    const lastUrl = () => onUrlUpdate.mock.lastCall![0];
    return { result, lastUrl };
};

describe('useSearchCriteria', () => {
    it('reads the search from the link and drops what does not parse', () => {
        const { result } = open('?q=Budva&beds=5&amenities=gym,parking&baths=lots&country=narnia');
        expect(result.current[0]).toEqual({ ...initialFilters, query: 'Budva', beds: 5, amenities: ['gym', 'parking'] });
    });

    it('writes a choice as one new history entry and leaves other parameters alone', async () => {
        const { result, lastUrl } = open('?beds=2&utm_source=x');
        act(() => result.current[1]({ ...initialFilters, beds: 4, hasPool: true }));
        await waitFor(() => expect(result.current[0]).toMatchObject({ beds: 4, hasPool: true }));
        expect(Object.fromEntries(lastUrl().searchParams)).toEqual({ beds: '4', hasPool: 'true', utm_source: 'x' });
        expect(lastUrl().options.history).toBe('push');
    });

    it('removes cleared filters, and replaces history when asked', async () => {
        const { result, lastUrl } = open('?beds=2&furnishing=furnished');
        act(() => result.current[1](initialFilters, { history: 'replace' }));
        await waitFor(() => expect(result.current[0]).toEqual(initialFilters));
        expect(lastUrl().queryString).toBe('');
        expect(lastUrl().options.history).toBe('replace');
    });

    it('reads the older ?city= and writes it back as q', async () => {
        const { result, lastUrl } = open('?city=Tirana');
        expect(result.current[0].query).toBe('Tirana');
        act(() => result.current[1]({ ...result.current[0], beds: 1 }));
        await waitFor(() => expect(result.current[0].beds).toBe(1));
        expect(Object.fromEntries(lastUrl().searchParams)).toEqual({ q: 'Tirana', beds: '1' });
    });
});

describe('useSearchCriteria inside the app router', () => {
    afterEach(() => window.history.replaceState(null, '', '/'));

    it('follows query strings written with replaceQueryString', async () => {
        window.history.replaceState(null, '', '/en/search?beds=2');
        const wrapper = ({ children }: { children: ReactNode }) => (
            <RouterProvider router={createMemoryRouter([{ path: '*', element: <NuqsAdapter>{children}</NuqsAdapter> }])} />
        );
        const { result } = renderHook(() => useSearchCriteria(), { wrapper });
        expect(result.current[0].beds).toBe(2);
        act(() => replaceQueryString('beds=3'));
        await waitFor(() => expect(result.current[0].beds).toBe(3));
    });
});
