/** The filters in the real router: links, Back, the sidebar's bare link, and typing. */
import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberSearch } from '../data/lastSearch';
import { useSearchFilters } from '../presentation/hooks/useSearchFilters';

type Router = ReturnType<typeof createBrowserRouter>;
let router: Router | null = null;

const open = async (url: string) => {
    window.history.replaceState(null, '', url);
    const onReplaced = vi.fn();
    let children_: ReactNode = null;
    router = createBrowserRouter([{ path: '*', Component: () => <NuqsAdapter>{children_}</NuqsAdapter> }]);
    const wrapper = ({ children }: { children: ReactNode }) => {
        children_ = children;
        return <RouterProvider router={router!} />;
    };
    const { result } = renderHook(() => useSearchFilters(onReplaced), { wrapper });
    await waitFor(() => expect(result.current.isReady).toBe(true));
    return { result, onReplaced };
};
const url = () => window.location.search;

describe('useSearchFilters', () => {
    beforeEach(() => rememberSearch(''));
    afterEach(() => {
        router?.dispose();
        window.history.replaceState(null, '', '/');
    });

    it('writes a choice into the link, and Back undoes it', async () => {
        const { result, onReplaced } = await open('/en/search?beds=2');
        expect(result.current.filters.beds).toBe(2);
        act(() => result.current.applyFilters({ ...result.current.filters, baths: 2 }));
        await waitFor(() => expect(url()).toBe('?beds=2&baths=2'));
        expect(onReplaced).not.toHaveBeenCalled();
        act(() => window.history.back());
        await waitFor(() => expect(result.current.criteria.baths).toBeNull());
        expect(url()).toBe('?beds=2');
        await waitFor(() => expect(onReplaced).toHaveBeenCalledTimes(1));
    });

    it('shows typing at once and searches for it when it settles', async () => {
        const { result } = await open('/en/search');
        act(() => result.current.typeText('Bud'));
        act(() => result.current.typeText('Budva '));
        expect(result.current.filters.query).toBe('Budva ');
        expect(result.current.criteria.query).toBe('');
        await waitFor(() => expect(url()).toBe('?q=Budva'));
        expect(result.current.filters.query).toBe('Budva ');
    });

    it('takes half-typed text along with a filter chosen meanwhile, once', async () => {
        const { result } = await open('/en/search');
        act(() => result.current.typeText('Budva'));
        act(() => result.current.applyFilters({ ...result.current.filters, beds: 3 }));
        const inLink = () => Object.fromEntries(new URLSearchParams(url()));
        await waitFor(() => expect(inLink()).toEqual({ q: 'Budva', beds: '3' }));
        await new Promise((resolve) => setTimeout(resolve, 350));
        expect(inLink()).toEqual({ q: 'Budva', beds: '3' });
    });

    it('can show a place without searching for its name', async () => {
        const { result } = await open('/en/search');
        act(() => result.current.showText('Tirana, Albania'));
        expect(result.current.filters.query).toBe('Tirana, Albania');
        expect(result.current.criteria.query).toBe('');
        expect(url()).toBe('');
    });

    it('brings the last search back on a bare link, but not on Back', async () => {
        const { result } = await open('/en/search');
        act(() => result.current.applyFilters({ ...result.current.filters, beds: 4 }));
        await waitFor(() => expect(url()).toBe('?beds=4'));
        await act(() => router!.navigate('/en/search'));
        await waitFor(() => expect(url()).toBe('?beds=4'));
        expect(result.current.criteria.beds).toBe(4);
        act(() => window.history.go(-2));
        await waitFor(() => expect(result.current.criteria.beds).toBeNull());
        expect(url()).toBe('');
    });

    it('follows a new link to the page', async () => {
        const { result, onReplaced } = await open('/en/search?beds=2');
        await act(() => router!.navigate('/en/search?q=Bar'));
        await waitFor(() => expect(result.current.filters).toMatchObject({ query: 'Bar', beds: null }));
        expect(onReplaced).toHaveBeenCalled();
    });
});
