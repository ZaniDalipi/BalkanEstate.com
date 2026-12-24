import L from 'leaflet';
import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types/models';
import { listInView } from '../presentation/listInView';
import { parseBounds, serializeBounds } from '../presentation/mapBounds';

const at = (id: string, lat: number): Property => ({ id, lat, lng: 19, city: id, country: 'X', status: 'active' }) as Property;
const box = (south: number) => L.latLngBounds([south, 18], [south + 1, 20]);
const [near, far] = [at('near', 42.5), at('far', 45.5)];
const view = { drawnBounds: null, mapBounds: box(42), showAll: false, isLoading: false };
const ids = (list: Property[]) => list.map((p) => p.id);

describe('listInView', () => {
    it('lists what is on the map, or in the drawn area when there is one', () => {
        expect(ids(listInView([near, far], view).listProperties)).toEqual(['near']);
        expect(ids(listInView([near, far], { ...view, drawnBounds: box(45) }).listProperties)).toEqual(['far']);
    });

    it('says so when the nearest matches are elsewhere', () => {
        const result = listInView([far], view);
        expect(ids(result.listProperties)).toEqual(['far']);
        expect(result.outOfArea).toBe('nearest');
    });

    it('lists everything after a reset on a phone, and claims nothing while loading', () => {
        expect(listInView([near, far], { ...view, showAll: true }).listProperties).toHaveLength(2);
        expect(listInView([far], { ...view, isLoading: true }).outOfArea).toBeNull();
    });

    it('keeps bounds through JSON and survives a broken one', () => {
        expect(parseBounds(serializeBounds(box(42)))?.equals(box(42))).toBe(true);
        expect(parseBounds('{')).toBeNull();
    });
});
