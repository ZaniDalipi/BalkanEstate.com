/**
 * Characterization of the My Listings tab before it is split (P3-B6e): what it
 * asks the list for, the order it shows, each action's confirmation and the
 * mutation it ends in, the drafts kept on the device, and the empty, error and
 * load-more states. The card and the filter bar are stubbed: they have their
 * own tests.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';

vi.mock('react-i18next', () => {
    const t = (key: string, fallback?: unknown, opts?: Record<string, unknown>) => {
        const text = typeof fallback === 'string' ? fallback : key;
        const vars = (typeof fallback === 'object' ? fallback : opts) as Record<string, unknown> | undefined;
        return vars ? text.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k])) : text;
    };
    const translation = { t, i18n: { language: 'en' } };
    return { useTranslation: () => translation, initReactI18next: { type: '3rdParty', init: () => {} } };
});

const infinite = vi.fn();
const refetch = vi.fn();
const fetchNextPage = vi.fn();
vi.mock('@/src/features/properties', async (orig) => ({
    ...(await orig<object>()),
    useMyListingsInfinite: (...a: unknown[]) => infinite(...a),
    useRealtimeProperties: vi.fn(),
}));
const mutations = {
    renew: vi.fn(), markSold: vi.fn(), markRented: vi.fn(), markAvailable: vi.fn(), reassign: vi.fn(), remove: vi.fn(),
    dismiss: vi.fn(), pending: {}, feedback: {},
};
vi.mock('@/src/features/seller/presentation/hooks/useMyListingMutations', () => ({ useMyListingMutations: () => mutations }));
const drafts = { drafts: [] as { kind: 'sale' | 'rent'; title?: string; expiresAt: number }[], discardDraft: vi.fn() };
vi.mock('@/src/features/seller/presentation/hooks/useUnfinishedListingDrafts', () => ({ useUnfinishedListingDrafts: () => drafts }));
vi.mock('@/src/features/seller/presentation/components/myListings/MyListingCard', () => ({
    MyListingCard: (p: { property: Property; canReassignToAgency: boolean; onAction: (a: string, id: string) => void; onDelete: (id: string) => void }) => (
        <div data-testid="card" data-agency={String(p.canReassignToAgency)}>
            <span>{p.property.id}</span>
            {['renew', 'promote', 'extendPromotion', 'video', 'moveToAgency', 'moveToPrivate', 'markSold', 'markRented', 'markAvailable'].map(a => (
                <button key={a} onClick={() => p.onAction(a, p.property.id)}>{`${a} ${p.property.id}`}</button>
            ))}
            <button onClick={() => p.onDelete(p.property.id)}>{`delete ${p.property.id}`}</button>
        </div>
    ),
}));
vi.mock('@/src/features/seller/presentation/components/myListings/MyListingsFilters', () => ({
    MyListingsFilters: (p: { onSearch: (v: string) => void; onStatus: (v: string) => void; onRole: (v: string) => void; onListingType: (v: string) => void; roleCounts: unknown; listingTypeCounts: unknown }) => (
        <div>
            <input aria-label="search" onChange={e => p.onSearch(e.target.value)} />
            <button onClick={() => p.onStatus('sold')}>status sold</button>
            <button onClick={() => p.onStatus('draft')}>status draft</button>
            <button onClick={() => p.onRole('agent')}>role agent</button>
            <button onClick={() => p.onListingType('rent')}>type rent</button>
            <span data-testid="filter-counts">{JSON.stringify({ role: p.roleCounts, type: p.listingTypeCounts })}</span>
        </div>
    ),
}));
const promotionModal = vi.fn();
vi.mock('@/src/features/promotions', () => ({
    PromotionModal: (p: { isOpen: boolean; onSuccess: () => void } & Record<string, unknown>) => {
        promotionModal(p);
        return p.isOpen ? <button onClick={p.onSuccess}>promotion paid</button> : null;
    },
}));
vi.mock('@/src/features/videos', () => ({ VideoGenerator: () => <div>video generator</div> }));
const navigate = vi.fn();
vi.mock('@/src/app/router/navigation', () => ({ navigate: (...a: unknown[]) => navigate(...a), goBack: vi.fn() }));
vi.mock('@/src/app/router/useRouteView', () => ({ useRouteView: () => ({ view: 'account' }) }));
const appState = { currentUser: { id: 'u1', role: 'private_seller' as string, agencyName: undefined as string | undefined, agencyId: undefined as string | undefined } };
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: appState }) }));

const { default: MyListings } = await import('@/src/features/seller/presentation/components/MyListings');

const listing = (id: string, over: Partial<Property> = {}): Property =>
    ({ id, status: 'active', listingType: 'sale', createdAsRole: 'private_seller', createdAt: 1000, lastRenewed: 1000, title: id, address: 'a', city: 'c', ...over } as Property);

const counts = (over = {}) => ({ all: 3, private_seller: 3, agent: 0, sale: 3, rent: 0, ...over });
const listResult = (over: Record<string, unknown> = {}) => ({
    listings: [] as Property[], counts: counts(), isLoading: false, isError: false, isFetchingNextPage: false,
    hasMore: false, fetchNextPage, refetch, setListings: vi.fn(), setCounts: vi.fn(), ...over,
});

class Observer { observe() {} disconnect() {} }

beforeEach(() => {
    vi.useRealTimers();
    (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = Observer;
    [infinite, refetch, fetchNextPage, navigate, promotionModal, drafts.discardDraft, ...Object.values(mutations).filter(v => typeof v === 'function')]
        .forEach(m => (m as ReturnType<typeof vi.fn>).mockReset());
    drafts.drafts = [];
    appState.currentUser = { id: 'u1', role: 'private_seller', agencyName: undefined, agencyId: undefined };
});

const show = (listings: Property[], over: Record<string, unknown> = {}) => {
    infinite.mockReturnValue(listResult({ listings, ...over }));
    return render(<MyListings sellerId="u1" />);
};
const ids = () => screen.queryAllByTestId('card').map(c => within(c).getByText(/^[a-z0-9-]+$/).textContent);

describe('the list', () => {
    it('shows active first, then the most recently renewed or created', () => {
        show([
            listing('sold-new', { status: 'sold', createdAt: 9000 }),
            listing('old', { lastRenewed: 2000 }),
            listing('renewed', { createdAt: 100, lastRenewed: 5000 }),
            listing('rented', { status: 'rented', createdAt: 8000 }),
            listing('pending', { status: 'pending' }),
        ]);
        expect(ids()).toEqual(['renewed', 'old', 'pending', 'rented', 'sold-new']);
        expect(screen.getByText('My Listings (3)')).toBeTruthy();
    });

    it('asks the server with the filters; the search waits 300 ms', () => {
        vi.useFakeTimers();
        show([]);
        expect(infinite).toHaveBeenLastCalledWith({ status: 'all', listingType: undefined, role: undefined, search: '' });
        fireEvent.click(screen.getByText('status sold'));
        fireEvent.click(screen.getByText('role agent'));
        fireEvent.click(screen.getByText('type rent'));
        expect(infinite).toHaveBeenLastCalledWith({ status: 'sold', listingType: 'rent', role: 'agent', search: '' });
        fireEvent.change(screen.getByLabelText('search'), { target: { value: '  BE-12 ' } });
        act(() => { vi.advanceTimersByTime(299); });
        expect(infinite).toHaveBeenLastCalledWith(expect.objectContaining({ search: '' }));
        act(() => { vi.advanceTimersByTime(1); });
        expect(infinite).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'BE-12' }));
    });

    it('also filters what is loaded by the search text (id, title, address, city)', () => {
        show([listing('a', { propertyId: 'BE-12' }), listing('b', { city: 'Durres' }), listing('c')]);
        fireEvent.change(screen.getByLabelText('search'), { target: { value: 'durr' } });
        expect(ids()).toEqual(['b']);
    });

    it('offers the role and type filters only when both kinds exist', () => {
        show([], { counts: counts({ private_seller: 2, agent: 1, sale: 3, rent: 0 }) });
        expect(JSON.parse(screen.getByTestId('filter-counts').textContent!)).toEqual({
            role: { all: 3, private_seller: 2, agent: 1 }, type: null,
        });
    });
});

describe('actions', () => {
    it('renews straight away', () => {
        show([listing('p1')]);
        fireEvent.click(screen.getByText('renew p1'));
        expect(mutations.renew).toHaveBeenCalledWith('p1');
    });

    it('marks a sale listing sold after confirming', () => {
        show([listing('p1')]);
        fireEvent.click(screen.getByText('markSold p1'));
        expect(screen.getByText(/mark this property as sold/)).toBeTruthy();
        fireEvent.click(screen.getByText('common:confirm'));
        expect(mutations.markSold).toHaveBeenCalledWith('p1');
    });

    it('a rental asks until when; a past date is refused next to the field', () => {
        show([listing('r1', { listingType: 'rent' })]);
        fireEvent.click(screen.getByText('markRented r1'));
        const input = screen.getByLabelText('rental:status.rentedUntilLabel');
        fireEvent.change(input, { target: { value: '2001-01-01' } });
        fireEvent.click(screen.getAllByText('rental:status.markAsRented').at(-1)!);
        expect(screen.getByRole('alert').textContent).toBe('Choose today or a later date, or leave it empty.');
        expect(mutations.markRented).not.toHaveBeenCalled();
        fireEvent.change(input, { target: { value: '' } });
        fireEvent.click(screen.getAllByText('rental:status.markAsRented').at(-1)!);
        expect(mutations.markRented).toHaveBeenCalledWith('r1', '');
    });

    it('marks available after confirming', () => {
        show([listing('p1', { status: 'sold' })]);
        fireEvent.click(screen.getByText('markAvailable p1'));
        fireEvent.click(screen.getAllByText('rental:status.markAsAvailable').at(-1)!);
        expect(mutations.markAvailable).toHaveBeenCalledWith('p1');
    });

    it('moves a private listing to the agency, naming it', () => {
        appState.currentUser = { id: 'u1', role: 'agent', agencyName: 'Blue Homes', agencyId: 'a1' };
        show([listing('p1')]);
        expect(screen.getByTestId('card').dataset.agency).toBe('true');
        fireEvent.click(screen.getByText('moveToAgency p1'));
        expect(screen.getByText(/Move this listing to "Blue Homes"\?/)).toBeTruthy();
        fireEvent.click(screen.getByText('common:confirm'));
        expect(mutations.reassign).toHaveBeenCalledWith('p1', 'agent');
    });

    it('moves an agency listing back to private', () => {
        show([listing('p1', { createdAsRole: 'agent' as Property['createdAsRole'] })]);
        expect(screen.getByTestId('card').dataset.agency).toBe('false');
        fireEvent.click(screen.getByText('moveToPrivate p1'));
        fireEvent.click(screen.getByText('common:confirm'));
        expect(mutations.reassign).toHaveBeenCalledWith('p1', 'private_seller');
    });

    it('deletes after confirming', () => {
        show([listing('p1')]);
        fireEvent.click(screen.getByText('delete p1'));
        fireEvent.click(screen.getByText('Delete'));
        expect(mutations.remove).toHaveBeenCalledWith('p1');
    });

    it('opens the promotion (new or extension) and reloads once paid', () => {
        show([listing('p1', { promotionTier: 'featured' } as Partial<Property>)]);
        fireEvent.click(screen.getByText('extendPromotion p1'));
        expect(promotionModal).toHaveBeenLastCalledWith(expect.objectContaining({
            isOpen: true, propertyId: 'p1', propertyTitle: 'p1', isExtension: true, currentTier: 'featured',
        }));
        fireEvent.click(screen.getByText('promotion paid'));
        expect(refetch).toHaveBeenCalled();
    });

    it('opens the video maker', () => {
        show([listing('p1')]);
        fireEvent.click(screen.getByText('video p1'));
        expect(screen.getByText('video generator')).toBeTruthy();
    });
});

describe('states', () => {
    it('shows three card placeholders while loading, and no empty state', () => {
        const { container } = show([], { isLoading: true, counts: counts({ all: 0 }) });
        expect(screen.queryAllByTestId('card')).toHaveLength(0);
        expect(container.querySelectorAll('[aria-hidden="true"].motion-safe\\:animate-pulse')).toHaveLength(3);
        expect(screen.queryByText('No Listings Yet')).toBeNull();
    });

    it('offers a retry when loading fails', () => {
        show([], { isError: true });
        expect(screen.getByRole('alert').textContent).toContain("Your listings couldn't be loaded.");
        fireEvent.click(screen.getByText('Try again'));
        expect(refetch).toHaveBeenCalled();
    });

    it('tells a new seller how to start, and a filtered one to widen', () => {
        const first = show([], { counts: counts({ all: 0 }) });
        expect(screen.getByText('No Listings Yet')).toBeTruthy();
        first.unmount();
        show([]);
        fireEvent.click(screen.getByText('status sold'));
        expect(screen.getByText('No Listings Found')).toBeTruthy();
        expect(screen.getByText(/Try selecting "All" status\./)).toBeTruthy();
    });

    it('loads more on request', () => {
        show([listing('p1')], { hasMore: true });
        fireEvent.click(screen.getByText('Load more'));
        expect(fetchNextPage).toHaveBeenCalled();
    });

    it('lists the drafts kept on the device, to continue or discard', () => {
        drafts.drafts = [{ kind: 'rent', title: 'Flat', expiresAt: Date.now() + 1000 }];
        show([]);
        expect(screen.getByText('Unfinished rental listing: Flat')).toBeTruthy();
        fireEvent.click(screen.getByText('Continue'));
        expect(navigate).toHaveBeenCalledWith(expect.stringContaining('rent'));
        fireEvent.click(screen.getByText('Discard'));
        expect(drafts.discardDraft).toHaveBeenCalledWith('rent');
    });

    it('starts a new sale or rental listing', () => {
        show([]);
        fireEvent.click(screen.getByText('New Sale Listing'));
        fireEvent.click(screen.getByText('New Rental Listing'));
        expect(navigate.mock.calls.map(c => c[0])).toHaveLength(2);
        expect(navigate.mock.calls[0][0]).not.toBe(navigate.mock.calls[1][0]);
    });
});
