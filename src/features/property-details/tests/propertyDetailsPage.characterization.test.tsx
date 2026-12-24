/**
 * Characterization tests for the listing page, written before the P3-B6b split and kept
 * unchanged after it (except for mock paths that follow file moves): what an owner and a
 * visitor can do, the rented/available requests and their optimistic updates, the sold and
 * rented banners, the SEO tags, share, contact and the realtime delete redirect.
 * Heavy children (gallery, maps, area cards, rental sections) are stubbed. The test i18n
 * mock returns keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Property } from '@/src/shared/types';

type Props = Record<string, unknown>;
const h = vi.hoisted(() => ({
  app: {
    state: { currentUser: null as null | { id: string }, user: null, isAuthenticated: false, properties: [] as unknown[] },
    dispatch: vi.fn(),
    createConversation: vi.fn(async () => ({ id: 'c1' })),
    fetchProperties: vi.fn(),
  },
  // The loaded listings moved from AppContext into the properties feature (after B8): the
  // marks go through its listingActions and the reload through loadListings, spied here.
  listings: { markRented: vi.fn(), markAvailable: vi.fn() },
  saved: { list: [] as { id: string }[], toggle: vi.fn(async () => undefined) },
  fresh: { value: undefined as undefined | Record<string, unknown> },
  realtime: { options: {} as Record<string, (data: { propertyId: string }) => void> },
  api: { rented: vi.fn(async () => ({})), available: vi.fn(async () => ({})) },
  nav: { navigate: vi.fn(), goBack: vi.fn() },
  seo: { props: {} as Record<string, unknown> },
  notify: { error: vi.fn(async () => undefined) },
}));

vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => h.app }));
// The conversations moved from AppContext into the messaging feature: its
// openConversation is mocked here with the same stub, and the inbox request is read from its store.
vi.mock('@/src/features/messaging', async (orig) => ({ ...(await orig<object>()), openConversation: (id: string) => (h.app.createConversation as unknown as (id: string) => Promise<{ id: string }>)(id) }));
vi.mock('@/src/features/saved', () => ({ useSavedHomes: () => h.saved.list, useToggleSavedHome: () => h.saved.toggle }));
vi.mock('@/src/features/properties', () => ({
  listingActions: h.listings,
  loadListings: () => h.app.fetchProperties(),
  useProperty: () => ({ property: h.fresh.value }),
  useRealtimeProperties: (options: Record<string, (data: { propertyId: string }) => void>) => { h.realtime.options = options; return { isConnected: false }; },
  // Main replaced the source badge with the original-listing link and the seller's
  // other listings with a server query (harness: the new exports, inert).
  useRelatedListings: () => ({ listings: [], isLoading: false }),
  otherActive: () => [],
  originalListingUrl: () => null,
  OriginalListingLink: () => null,
  // B8g: mark rented/available moved here from services/apiService (harness: same mocks).
  markPropertyAsRented: h.api.rented,
  markPropertyAsAvailable: h.api.available,
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: h.nav.navigate, goBack: h.nav.goBack, localizePath: (p: string) => p }));
vi.mock('@/src/app/router/AppLink', () => ({ AppLink: ({ children }: { children?: React.ReactNode }) => <a>{children}</a> }));
vi.mock('@/src/features/analytics/presentation/hooks/useTrackView', () => ({ useTrackView: vi.fn() }));
vi.mock('@/src/shared/hooks/useRecentlyViewed', () => ({ useRecentlyViewed: () => ({ trackView: vi.fn() }) }));
vi.mock('@/src/shared/hooks/useNotification', () => ({ useNotification: () => ({ error: h.notify.error }) }));
vi.mock('@/src/shared/components/seo', () => ({
  SEO: (props: Props) => { h.seo.props = props; return null; },
  Breadcrumbs: () => null,
  generatePropertyBreadcrumbs: () => [],
}));
vi.mock('@/src/shared/components/marketing/SocialShare', () => ({ SocialShare: () => null }));
vi.mock('@/src/features/property-details/presentation/components/listing', () => ({
  ImageEditorModal: () => null,
  PropertyGallery: () => <div data-testid="gallery" />,
  PropertyInfo: () => null,
  PropertyContact: ({ onContactSeller }: { onContactSeller: () => void }) => <button type="button" onClick={onContactSeller}>contact-seller</button>,
  PropertyMapLink: () => null,
  NeighborhoodInsights: () => null,
}));
vi.mock('@/src/features/property-details/presentation/components/listing/SimilarProperties', () => ({ default: () => null }));
vi.mock('@/src/features/agencies', () => ({ FeaturedAgencies: () => null }));
vi.mock('@/src/features/rental', () => ({
  RentalTermsSection: () => null,
  RentalHistorySection: ({ isOwner }: { isOwner: boolean }) => <div data-testid="rental-history" data-owner={String(isOwner)} />,
  RentalRulesByCountry: () => null,
  ScheduleViewingModal: () => null,
}));
vi.mock('@/src/features/promotions', () => ({ PromotionModal: () => <div data-testid="promotion-modal" /> }));
vi.mock('@/src/features/listing-events', () => ({ ListingEventBanner: () => null }));
vi.mock('@/src/features/developments', () => ({ ListingResidenceBadge: () => null }));
vi.mock('@/src/features/promo', () => ({ AdSlot: () => <div data-testid="ad" /> }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/src/shared/components/avatar/DefaultAvatar', () => ({ default: () => null }));
vi.mock('@/shared/components/property/SellerAvatar', () => ({ default: () => null }));
vi.mock('../presentation/components/ImageViewerModal', () => ({ default: () => <div data-testid="photo-viewer" /> }));
vi.mock('../presentation/components/FloorPlanViewerModal', () => ({ default: () => null }));
vi.mock('../presentation/components/PropertySectionNav', () => ({ default: () => null }));
vi.mock('../presentation/components/PropertyPriceHistory', () => ({ default: () => null }));
vi.mock('../presentation/components/area-prices/NeighborhoodPrices', () => ({ default: () => null }));
vi.mock('../presentation/components/area-insights/AirQualityCard', () => ({ default: () => null }));
vi.mock('../presentation/components/area-insights/ZoneDynamicsCard', () => ({ default: () => null }));
vi.mock('../presentation/components/area-insights/NoiseCard', () => ({ default: () => null }));
vi.mock('../presentation/components/area-insights/TrafficCard', () => ({ default: () => null }));

import { conversationsNow } from '@/src/features/messaging';
import PropertyDetailsPage from '@/src/features/property-details/PropertyDetailsPage.page';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const DAY = 86_400_000;
const home = (extra: Partial<Property> = {}): Property => ({
  id: 'p1', sellerId: 'owner', status: 'active', listingType: 'sale', title: 'Sea flat', price: 120_000,
  address: 'Rr. 1', city: 'Durrës', country: 'Albania', beds: 2, baths: 1, sqft: 60, yearBuilt: 2010,
  description: 'Bright flat by the sea.', specialFeatures: [], materials: [], amenities: [],
  imageUrl: 'https://img.example/a.jpg', images: [], lat: 41.3, lng: 19.4, propertyType: 'apartment',
  createdAt: Date.now() - 3 * DAY, seller: { type: 'agent', name: 'Ana', phone: '+355 1', agentId: 'a9' },
  ...extra,
});

const signIn = (id: string | null) => {
  h.app.state = { ...h.app.state, currentUser: id ? { id } : null, isAuthenticated: !!id };
};
const show = (property: Property, path = '/property/p1') =>
  render(<MemoryRouter initialEntries={[path]}><PropertyDetailsPage property={property} /></MemoryRouter>);
const button = (name: string) => screen.getByRole('button', { name });
const dialog = () => screen.getByRole('dialog');

beforeEach(() => {
  // jsdom has no element scrolling; the page scrolls its container to the top on open.
  Element.prototype.scrollTo = vi.fn() as unknown as Element['scrollTo'];
  h.app.state = { currentUser: null, user: null, isAuthenticated: false, properties: [] };
  h.app.dispatch.mockReset();
  h.app.createConversation.mockReset().mockResolvedValue({ id: 'c1' });
  h.app.fetchProperties.mockReset();
  h.listings.markRented.mockReset();
  h.listings.markAvailable.mockReset();
  h.saved.list = [];
  h.saved.toggle.mockReset();
  h.fresh.value = undefined;
  h.realtime.options = {};
  h.api.rented.mockReset().mockResolvedValue({});
  h.api.available.mockReset().mockResolvedValue({});
  h.nav.navigate.mockReset();
  h.nav.goBack.mockReset();
  h.seo.props = {};
  h.notify.error.mockReset();
});
afterEach(() => vi.restoreAllMocks());

describe('owner and visitor', () => {
  it('gives the owner Promote and, on a rental, Mark as rented; a visitor gets the contact bar', () => {
    signIn('owner');
    const { unmount } = show(home({ listingType: 'rent', price: 600 }));
    expect(button('property:actions.promote')).toBeInTheDocument();
    expect(button('rental:status.markAsRented')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'property:seller.viewProfile' })).toBeNull();
    expect(screen.getByTestId('rental-history')).toHaveAttribute('data-owner', 'true');
    unmount();

    signIn('someone');
    show(home({ listingType: 'rent', price: 600 }));
    expect(screen.queryByRole('button', { name: 'property:actions.promote' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'rental:status.markAsRented' })).toBeNull();
    expect(button('property:seller.viewProfile')).toBeInTheDocument();
    expect(screen.getByTestId('rental-history')).toHaveAttribute('data-owner', 'false');
  });

  it('offers Extend for a promoted listing and opens the promotion dialog', () => {
    signIn('owner');
    show(home({ isPromoted: true }));
    fireEvent.click(button('property:actions.extendPromotion'));
    expect(screen.getByTestId('promotion-modal')).toBeInTheDocument();
  });

  it('hides Promote and the contact bar on a sold listing, and shows the sold banner', () => {
    signIn('owner');
    const { unmount } = show(home({ status: 'sold' }));
    expect(screen.queryByRole('button', { name: 'property:actions.promote' })).toBeNull();
    expect(screen.getByText('property:status.soldBanner')).toBeInTheDocument();
    unmount();
    signIn(null);
    show(home({ status: 'sold' }));
    expect(screen.queryByRole('button', { name: 'property:seller.viewProfile' })).toBeNull();
  });

  it("opens the agent's profile from the contact bar", () => {
    show(home());
    fireEvent.click(button('property:seller.viewProfile'));
    expect(h.nav.navigate).toHaveBeenCalledWith('/agents/a9');
  });
});

describe('rental status', () => {
  it('marks a rental as rented: optimistic update, then the request with date, tenant and notes', async () => {
    signIn('owner');
    show(home({ listingType: 'rent', price: 600 }));
    const events: Event[] = [];
    const listen = (e: Event) => events.push(e);
    window.addEventListener('property-status-update', listen);
    window.addEventListener('property-status-changed', listen);

    fireEvent.click(button('rental:status.markAsRented'));
    const until = new Date(Date.now() + 30 * DAY).toISOString().split('T')[0];
    const form = within(dialog());
    fireEvent.change(form.getByPlaceholderText('rental:status.tenantNamePlaceholder'), { target: { value: '  Ilir ' } });
    fireEvent.change(form.getByPlaceholderText('rental:status.rentalNotesPlaceholder'), { target: { value: ' 1 year ' } });
    fireEvent.change(dialog().querySelector('input[type="date"]') as HTMLInputElement, { target: { value: until } });
    fireEvent.click(form.getByRole('button', { name: 'rental:status.markAsRented' }));

    expect(h.listings.markRented).toHaveBeenCalledWith('p1', expect.any(Number), new Date(until).getTime());
    await waitFor(() => expect(h.api.rented).toHaveBeenCalledWith('p1', until, 'Ilir', '1 year'));
    await waitFor(() => expect(h.app.fetchProperties).toHaveBeenCalled());
    expect(events.map(e => e.type)).toEqual(['property-status-update', 'property-status-changed']);
    expect((events[0] as CustomEvent).detail).toMatchObject({ id: 'p1', status: 'rented' });
    window.removeEventListener('property-status-update', listen);
    window.removeEventListener('property-status-changed', listen);
  });

  it('sends no date, tenant or notes when they are left empty', async () => {
    signIn('owner');
    show(home({ listingType: 'rent', price: 600 }));
    fireEvent.click(button('rental:status.markAsRented'));
    fireEvent.click(within(dialog()).getByRole('button', { name: 'rental:status.markAsRented' }));
    await waitFor(() => expect(h.api.rented).toHaveBeenCalledWith('p1', undefined, undefined, undefined));
  });

  it('refuses a date in the past', () => {
    signIn('owner');
    show(home({ listingType: 'rent', price: 600 }));
    fireEvent.click(button('rental:status.markAsRented'));
    const past = new Date(Date.now() - 3 * DAY).toISOString().split('T')[0];
    fireEvent.change(dialog().querySelector('input[type="date"]') as HTMLInputElement, { target: { value: past } });
    expect(within(dialog()).getByText('rental:status.dateInPastError')).toBeInTheDocument();
    expect(within(dialog()).getByRole('button', { name: 'rental:status.markAsRented' })).toBeDisabled();
  });

  it('rolls the rented mark back when the request fails', async () => {
    h.api.rented.mockRejectedValueOnce(new Error('down'));
    signIn('owner');
    show(home({ listingType: 'rent', price: 600 }));
    fireEvent.click(button('rental:status.markAsRented'));
    fireEvent.click(within(dialog()).getByRole('button', { name: 'rental:status.markAsRented' }));
    await waitFor(() => expect(h.listings.markAvailable).toHaveBeenCalledWith('p1'));
    expect(screen.queryByText('property:status.rentedBanner')).toBeNull();
    expect(h.app.fetchProperties).not.toHaveBeenCalled();
  });

  it('shows a rented listing as rented and marks it available after confirming', async () => {
    signIn('owner');
    show(home({ listingType: 'rent', price: 600, status: 'rented' }));
    expect(screen.getByText('property:status.rentedBanner')).toBeInTheDocument();
    fireEvent.click(button('rental:status.markAsAvailable'));
    fireEvent.click(within(dialog()).getByRole('button', { name: 'rental:status.markAsAvailable' }));
    expect(h.listings.markAvailable).toHaveBeenCalledWith('p1');
    await waitFor(() => expect(h.api.available).toHaveBeenCalledWith('p1'));
    await waitFor(() => expect(h.app.fetchProperties).toHaveBeenCalled());
    expect(screen.queryByText('property:status.rentedBanner')).toBeNull();
  });

  it('rolls the available mark back when the request fails', async () => {
    h.api.available.mockRejectedValueOnce(new Error('down'));
    signIn('owner');
    show(home({ listingType: 'rent', price: 600, status: 'rented' }));
    fireEvent.click(button('rental:status.markAsAvailable'));
    fireEvent.click(within(dialog()).getByRole('button', { name: 'rental:status.markAsAvailable' }));
    await waitFor(() => expect(h.listings.markRented).toHaveBeenCalledWith('p1'));
    expect(screen.getByText('property:status.rentedBanner')).toBeInTheDocument();
  });

  it('keeps showing an expired rental as rented (the later sync effect wins; recorded open item)', () => {
    show(home({ listingType: 'rent', price: 600, status: 'rented', rentedUntil: Date.now() - 5 * DAY }));
    expect(screen.getByText(/property:status.rentedBanner/)).toBeInTheDocument();
  });
});

describe('SEO', () => {
  it('uses the title, city and country, with the price, and indexes an active own listing', () => {
    show(home());
    expect(h.seo.props).toMatchObject({
      title: 'Sea flat – Durrës, Albania',
      type: 'product',
      noindex: false,
      image: 'https://img.example/a.jpg',
    });
    expect(String(h.seo.props.description)).toMatch(/^property:seo\.description Bright flat by the sea\.$/);
    expect(String(h.seo.props.canonical)).toMatch(/\/property\/.*p1/);
    expect(h.seo.props.property).toMatchObject({ price: 120_000, currency: 'EUR', city: 'Durrës', listingType: 'sale' });
    expect(screen.getAllByTestId('ad').length).toBeGreaterThan(0);
  });

  it('writes a short description when facts are missing', () => {
    show(home({ sqft: 0, description: '', beds: undefined, baths: undefined, title: '' }));
    expect(h.seo.props.title).toBe('property:seo.title');
    expect(h.seo.props.description).toBe('apartment for property:seo.forSale in Durrës, Albania · €120,000.');
  });

  it('keeps imported and off-market listings out of the index, and shows no ads next to imported ones', () => {
    const { unmount } = show(home({ source: 'other-site' } as Partial<Property>));
    expect(h.seo.props.noindex).toBe(true);
    expect(screen.queryByTestId('ad')).toBeNull();
    unmount();
    show(home({ status: 'sold' }));
    expect(h.seo.props.noindex).toBe(true);
  });
});

describe('page actions', () => {
  it('shares through the share sheet with the listing text', async () => {
    const share = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    show(home({ livingRooms: 1 }));
    fireEvent.click(button('property:actions.share'));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(share).toHaveBeenCalledWith({
      title: 'Rr. 1, Durrës',
      text: 'Check out this property: 2 bedrooms, 1 bathroom, 1 living room, 60m². See the 3D map tour and full details.',
      url: expect.stringMatching(/\/property\/.*p1/),
    });
    Reflect.deleteProperty(navigator, 'share');
  });

  it('copies the link and says so when there is no share sheet', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    show(home({ propertyType: 'land' }));
    fireEvent.click(button('property:actions.share'));
    await waitFor(() => expect(screen.getByText('property:toast.linkCopied')).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^Check out this property: 60m²\. See the 3D map tour and full details\.\nhttp.*\/property\//));
  });

  it('starts a conversation with the seller, or asks a visitor to sign in', async () => {
    show(home());
    fireEvent.click(screen.getAllByRole('button', { name: 'contact-seller' })[0]);
    expect(h.app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
    expect(h.app.createConversation).not.toHaveBeenCalled();
  });

  it('opens the inbox on the new conversation for a signed-in visitor', async () => {
    signIn('someone');
    show(home());
    fireEvent.click(screen.getAllByRole('button', { name: 'contact-seller' })[0]);
    await waitFor(() => expect(h.nav.navigate).toHaveBeenCalledWith('/inbox'));
    expect(h.app.createConversation).toHaveBeenCalledWith('p1');
    expect(conversationsNow().activeConversationId).toBe('c1');
  });

  it('tells the visitor when the conversation cannot be started', async () => {
    signIn('someone');
    h.app.createConversation.mockRejectedValueOnce(new Error('down'));
    show(home());
    fireEvent.click(screen.getAllByRole('button', { name: 'contact-seller' })[0]);
    await waitFor(() => expect(h.notify.error).toHaveBeenCalledWith('property:errors.errorTitle', 'property:errors.conversationFailed'));
    expect(h.nav.navigate).not.toHaveBeenCalled();
  });

  it('saves the home from the header, or asks a visitor to sign in', async () => {
    const property = home();
    const { unmount } = show(property);
    fireEvent.click(button('property:actions.favorite'));
    expect(h.app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
    unmount();
    signIn('someone');
    show(property);
    fireEvent.click(button('property:actions.favorite'));
    await waitFor(() => expect(h.saved.toggle).toHaveBeenCalledWith(property));
  });

  it('opens My Account from the header, or the sign-in dialog', () => {
    const { unmount } = show(home());
    fireEvent.click(button('common:login'));
    expect(h.app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    unmount();
    signIn('someone');
    show(home());
    fireEvent.click(button('common:myAccount'));
    expect(h.nav.navigate).toHaveBeenCalledWith('/account');
  });

  it('opens the photo viewer from the URL', () => {
    show(home({ images: [{ url: 'https://img.example/b.jpg', tag: 'other' }] }), '/property/p1?photo=2');
    expect(screen.getByTestId('photo-viewer')).toBeInTheDocument();
  });
});

describe('live data', () => {
  it('shows the fetched copy over the one handed over', () => {
    h.fresh.value = { id: 'p1', title: 'Renamed flat' };
    show(home());
    expect(h.seo.props.title).toBe('Renamed flat – Durrës, Albania');
  });

  it('refreshes on an update to this listing and leaves for the list when it is deleted', () => {
    show(home({ listingType: 'rent', price: 600 }));
    act(() => h.realtime.options.onPropertyUpdated({ propertyId: 'other' }));
    expect(h.app.fetchProperties).not.toHaveBeenCalled();
    act(() => h.realtime.options.onPropertyUpdated({ propertyId: 'p1' }));
    expect(h.app.fetchProperties).toHaveBeenCalledTimes(1);
    act(() => h.realtime.options.onPropertyDeleted({ propertyId: 'p1' }));
    expect(h.nav.navigate).toHaveBeenCalledWith('/rentals', { direction: 'back', replace: true });
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.app.dispatch);
});
