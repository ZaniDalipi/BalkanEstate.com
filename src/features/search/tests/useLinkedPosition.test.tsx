import { act, renderHook, waitFor } from '@testing-library/react';
import { withNuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { linkPosition, readPosition, type MapPosition } from '../domain/mapPosition';
import { useLinkedPosition } from '../presentation/hooks/useLinkedPosition';

const TIRANA = { lat: 41.327512, lng: 19.818934, zoom: 12 };
const DURRES = { lat: 41.3231, lng: 19.4414, zoom: 13 };

const render = (searchParams: string, first: MapPosition | null, own: [number, number] | null = null) => {
    const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>();
    const view = renderHook(({ at }: { at: MapPosition | null }) => useLinkedPosition(at, own), {
        wrapper: withNuqsTestingAdapter({ searchParams, onUrlUpdate, hasMemory: true }),
        initialProps: { at: first },
    });
    return { ...view, onUrlUpdate, link: () => onUrlUpdate.mock.lastCall?.[0] };
};
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 80)));

describe('useLinkedPosition', () => {
    it('leaves the link alone until the map moves', async () => {
        const { rerender, link, onUrlUpdate } = render('?beds=5', TIRANA);
        await settle();
        expect(onUrlUpdate).not.toHaveBeenCalled();
        rerender({ at: DURRES });
        await waitFor(() => expect(link()?.searchParams.get('lat')).toBe('41.3231'));
        expect(link()?.searchParams.get('beds')).toBe('5');
        expect(link()?.options.history).toBe('replace');
    });

    it('never writes where the visitor is, and takes an older position out', async () => {
        const { rerender, link } = render('?lat=42&lng=21&zoom=8', TIRANA, [DURRES.lat, DURRES.lng]);
        rerender({ at: DURRES });
        await waitFor(() => expect(link()?.searchParams.has('lat')).toBe(false));
        expect(link()?.searchParams.has('zoom')).toBe(false);
    });

    it('says nothing when the link already points here', async () => {
        const { onUrlUpdate } = render('?lat=41.3275&lng=19.8189&zoom=12', TIRANA);
        await settle();
        expect(onUrlUpdate).not.toHaveBeenCalled();
    });
});

describe('position in a link', () => {
    it('reads back what it writes', () => {
        const { lat, lng, zoom } = linkPosition(TIRANA);
        expect(readPosition(`?lat=${lat}&lng=${lng}&zoom=${zoom}`)).toEqual({ lat, lng, zoom });
        expect(readPosition('?lat=41.3&lng=19.8')?.zoom).toBe(18);
    });

    it('ignores what is not a place', () => {
        for (const bad of ['', '?lat=41', '?lat=abc&lng=19', '?lat=99&lng=19', '?lat=41&lng=19&zoom=900', '?lat=&lng=']) expect(readPosition(bad)).toBeNull();
    });
});
