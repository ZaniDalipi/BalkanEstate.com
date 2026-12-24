import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialFilters, type Filters } from '@/src/shared/types/models';
import { useSearchListings } from '../presentation/hooks/useSearchListings';

interface Asked { url: URL; signal?: AbortSignal }
let asked: Asked[] = [];
let answer: (url: URL) => object[] = () => [];
let isHanging = false;

const view = (lat: number) => JSON.stringify({ _southWest: { lat, lng: 19 }, _northEast: { lat: lat + 0.4, lng: 19.4 } });
const rows = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ id: `p${from + i}`, title: 't', lat: 42, lng: 19.1 }));

const render = (criteria: Partial<Filters>, bounds: string | null, enabled = true, more: { isCounted?: boolean; drawnBoundsJSON?: string } = {}) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(
        (props: { criteria: Filters; bounds: string | null; enabled: boolean }) =>
            useSearchListings(props.criteria, props.bounds, { isMapShown: true, isCounted: false, drawnBoundsJSON: null, ...more, enabled: props.enabled }),
        { wrapper, initialProps: { criteria: { ...initialFilters, ...criteria }, bounds, enabled } },
    );
};
const param = (name: string) => asked.map(({ url }) => url.searchParams.get(name));

describe('useSearchListings', () => {
    beforeEach(() => {
        asked = [];
        isHanging = false;
        answer = () => rows(60);
        vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => {
            const url = new URL(input, 'http://localhost');
            asked.push({ url, signal: init?.signal ?? undefined });
            if (isHanging) return new Promise(() => undefined);
            return Promise.resolve(new Response(JSON.stringify({ properties: answer(url) }), { headers: { 'content-type': 'application/json' } }));
        }));
    });

    it('asks once for the view, with the filters', async () => {
        const { result } = render({ beds: 5, hasPool: true }, view(42));
        await waitFor(() => expect(result.current.isPending).toBe(false));
        expect(asked).toHaveLength(1);
        expect(Object.fromEntries(asked[0].url.searchParams)).toMatchObject({ beds: '5', flags: 'hasPool', listingType: 'sale', limit: '500', count: 'false' });
        expect(Number(param('south')[0])).toBeLessThanOrEqual(42);
        expect(result.current.listings).toHaveLength(60);
        expect(result.current.answeredIds?.size).toBe(60);
    });

    it('finds what the text names wherever it is', async () => {
        answer = (url) => (url.searchParams.has('query') ? rows(1, 900) : rows(60));
        const { result } = render({ query: 'Penthouse' }, view(42));
        await waitFor(() => expect(result.current.listings).toHaveLength(61));
        const text = asked.find(({ url }) => url.searchParams.has('query'))!.url.searchParams;
        expect(text.get('query')).toBe('"Penthouse"');
        expect(text.has('south')).toBe(false);
    });

    it('has listings elsewhere ready when the view holds few', async () => {
        answer = (url) => (url.searchParams.has('south') ? [] : rows(3, 100));
        const { result } = render({}, view(42));
        await waitFor(() => expect(result.current.listings).toHaveLength(3));
        expect(param('limit')).toEqual(['500', '200']);
    });

    it('fetches the rest only of a view that filled the first answer', async () => {
        answer = (url) => rows(url.searchParams.get('limit') === '500' ? 500 : 800);
        const { result } = render({}, view(42));
        await waitFor(() => expect(result.current.listings).toHaveLength(800));
        expect(param('limit')).toEqual(['500', '3000']);
        expect(asked[1].url.searchParams.has('south')).toBe(true);
    });

    it('leaves the rest of a crowded view to the counts', async () => {
        answer = () => rows(500);
        const { result } = render({}, view(42), true, { isCounted: true });
        await waitFor(() => expect(result.current.inViewCount).toBe(500));
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(param('limit')).toEqual(['500']);
    });

    it('still lists a drawn area by itself when the view around it is crowded', async () => {
        answer = (url) => (Number(url.searchParams.get('south')) > 42 ? rows(4, 900) : rows(500));
        const { result } = render({}, view(42), true, { isCounted: true, drawnBoundsJSON: view(42.2) });
        await waitFor(() => expect(result.current.listings).toHaveLength(504));
    });

    it('cancels a search that a newer one replaced', async () => {
        isHanging = true;
        const { rerender } = render({ beds: 2 }, view(42));
        await waitFor(() => expect(asked).toHaveLength(1));
        rerender({ criteria: { ...initialFilters, beds: 3 }, bounds: view(42), enabled: true });
        await waitFor(() => expect(asked).toHaveLength(2));
        expect(asked[0].signal?.aborted).toBe(true);
        expect(asked[1].signal?.aborted).toBe(false);
    });

    it('asks nothing until the search is known', async () => {
        const { result } = render({}, null, false);
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(asked).toHaveLength(0);
        expect(result.current.isPending).toBe(true);
    });

    it('says when the listings could not be loaded', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
        const { result } = render({}, view(42));
        await waitFor(() => expect(result.current.isError).toBe(true));
    });
});
