import { describe, it, expect } from 'vitest';
import type { Property } from '@/src/shared/types';
import { canActAsAgent, reassignTarget, visibleMyListings } from '../domain/myListings';

const p = (id: string, over: Partial<Property> = {}) =>
    ({ id, status: 'active', listingType: 'sale', createdAt: 0, ...over } as Property);
const all = { search: '', status: 'all', role: 'all', listingType: 'all' } as const;

describe('visibleMyListings', () => {
    it('orders by status, then by the newer of renewed and created; ISO dates count too', () => {
        const out = visibleMyListings([
            p('draft', { status: 'draft', createdAt: 9 }),
            p('a', { createdAt: 5 }),
            p('b', { lastRenewed: '1970-01-01T00:00:00.010Z' as unknown as number }),
        ], all);
        expect(out.map(x => x.id)).toEqual(['b', 'a', 'draft']);
    });
    it('a listing without a type counts as a sale; role and status filter exactly', () => {
        const list = [p('x', { listingType: undefined }), p('y', { listingType: 'rent', createdAsRole: 'agent' as Property['createdAsRole'] })];
        expect(visibleMyListings(list, { ...all, listingType: 'sale' }).map(x => x.id)).toEqual(['x']);
        expect(visibleMyListings(list, { ...all, role: 'agent' }).map(x => x.id)).toEqual(['y']);
        expect(visibleMyListings(list, { ...all, status: 'sold' })).toEqual([]);
    });
    it('searches id, title, address and city, ignoring case and spaces around', () => {
        const list = [p('1', { propertyId: 'BE-7' }), p('2', { title: 'Sea view' }), p('3', { city: 'Ohrid' })];
        expect(visibleMyListings(list, { ...all, search: ' be-7 ' }).map(x => x.id)).toEqual(['1']);
        expect(visibleMyListings(list, { ...all, search: 'OHR' }).map(x => x.id)).toEqual(['3']);
    });
});

describe('agency moves', () => {
    it('any agent sign lets the seller move listings to an agency', () => {
        expect(canActAsAgent(null)).toBe(false);
        expect(canActAsAgent({ role: 'private_seller' })).toBe(false);
        expect(canActAsAgent({ role: 'agent' })).toBe(true);
        expect(canActAsAgent({ availableRoles: ['agent'] })).toBe(true);
        expect(canActAsAgent({ licenseNumber: 'L1' })).toBe(true);
        expect(canActAsAgent({ agencyId: 'a' })).toBe(true);
    });
    it('agency listings go back to private; others to the agency', () => {
        expect(reassignTarget('agent')).toBe('private_seller');
        expect(reassignTarget('private_seller')).toBe('agent');
        expect(reassignTarget(undefined)).toBe('agent');
    });
});
