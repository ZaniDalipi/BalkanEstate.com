/**
 * Characterization tests for the listing card, written before the P3-B6b split and kept
 * unchanged after it: its label and badges for each kind of listing, its prices, and what
 * each action does (open, favourite, compare, the city/country links). It is imported
 * through the feature's index, so the split does not touch these tests. The test i18n
 * mock returns keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types';

const app = vi.hoisted(() => ({
  state: { isAuthenticated: true, searchPageState: { filters: { query: '', country: 'any', beds: 2 } } },
  dispatch: vi.fn(),
  updateSearchPageState: vi.fn(),
}));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => app }));
const saved = vi.hoisted(() => ({ isSaved: false, toggle: vi.fn(async () => undefined) }));
vi.mock('@/src/features/saved', () => ({
  useIsSavedHome: () => saved.isSaved,
  useToggleSavedHome: () => saved.toggle,
}));
const nav = vi.hoisted(() => ({ navigate: vi.fn(), remember: vi.fn() }));
vi.mock('@/src/app/router/navigation', () => ({
  navigate: nav.navigate,
  localizePath: (p: string) => `/en${p}`,
}));
vi.mock('@/src/features/map', () => ({ rememberOpenedProperty: nav.remember }));
vi.mock('@/app/navigation/routePreload', () => ({ preloadRoute: vi.fn() }));

import { PropertyCard } from '@/src/features/property-details';
import { comparedIdsNow, compareActions as compare } from '@/src/features/comparison';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const DAY = 86_400_000;
const home = (extra: Partial<Property> = {}): Property => ({
  id: 'p1', sellerId: 's1', status: 'active', listingType: 'sale', title: 'Sea flat', price: 120_000,
  address: 'Rr. 1', city: 'Durrës', country: 'Albania', beds: 2, baths: 1, sqft: 60, yearBuilt: 2010,
  description: '', specialFeatures: [], materials: [], amenities: [], imageUrl: 'https://img.example/a.jpg', images: [],
  lat: 41.3, lng: 19.4, propertyType: 'apartment', createdAt: Date.now() - 30 * DAY,
  seller: { type: 'private', name: 'Sara', phone: '' },
  ...extra,
});

beforeEach(() => {
  app.state = { isAuthenticated: true, searchPageState: { filters: { query: '', country: 'any', beds: 2 } } };
  app.dispatch.mockReset();
  app.updateSearchPageState.mockReset();
  saved.isSaved = false;
  compare.clear();
  saved.toggle.mockReset();
  nav.navigate.mockReset();
  nav.remember.mockReset();
});
afterEach(() => vi.useRealTimers());

const card = () => screen.getByRole('article');
/** Intl puts a no-break space between the amount and the euro sign. */
const spaced = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const label = () => spaced(card().getAttribute('aria-label'));
const hasText = (text: string) => screen.getAllByText((_, el) => !!el && el.children.length === 0 && spaced(el.textContent) === text).length > 0;

describe('what the card says', () => {
  it('names the listing, its price, city and country', () => {
    render(<PropertyCard property={home()} />);
    expect(label()).toBe('Sea flat, 120.000 €, Durrës, Albania');
    expect(screen.getByText('PROPERTY:FORSALE')).toBeInTheDocument();
    expect(hasText('2.000 € property:ui.propertyCard.perM')).toBe(true);
  });

  it('shows a rental per month with its price per day', () => {
    render(<PropertyCard property={home({ listingType: 'rent', price: 600 })} />);
    expect(label()).toBe('Sea flat, 600 €/mo, Durrës, Albania');
    expect(screen.getByText('PROPERTY:FORRENT')).toBeInTheDocument();
    expect(hasText('20 €rental:perDay')).toBe(true);
  });

  it('says "by negotiation" instead of a price', () => {
    render(<PropertyCard property={home({ isNegotiable: true })} />);
    expect(card()).toHaveAttribute('aria-label', 'Sea flat, property:byNegotiation, Durrës, Albania');
  });

  it('marks new, reduced and sold listings', () => {
    const { rerender } = render(<PropertyCard property={home({ createdAt: Date.now() - DAY })} />);
    expect(screen.getByText('PROPERTY:STATUS.NEW')).toBeInTheDocument();
    rerender(<PropertyCard property={home({ originalPrice: 150_000 })} />);
    expect(screen.getByText('PROPERTY:PRICEDROP')).toBeInTheDocument();
    expect(screen.getByText('-20%')).toBeInTheDocument();
    rerender(<PropertyCard property={home({ status: 'sold', createdAt: Date.now() - DAY })} />);
    expect(screen.getByText('PROPERTY:SOLD')).toBeInTheDocument();
    expect(screen.queryByText('PROPERTY:STATUS.NEW')).toBeNull();
  });

  it('shows a rented home as rented, with its free date, until the day after its end date', () => {
    const until = new Date();
    until.setHours(12, 0, 0, 0);
    const { rerender } = render(<PropertyCard property={home({ listingType: 'rent', status: 'rented' })} />);
    expect(screen.getByText('PROPERTY:RENTED')).toBeInTheDocument();
    rerender(<PropertyCard property={home({ listingType: 'rent', status: 'rented', rentedUntil: until.getTime() })} />);
    expect(screen.getByText('rental:status.availableBadge')).toBeInTheDocument();
    rerender(<PropertyCard property={home({ listingType: 'rent', status: 'rented', rentedUntil: until.getTime() - DAY })} />);
    expect(screen.queryByText('rental:status.availableBadge')).toBeNull();
    expect(screen.getByText('PROPERTY:FORRENT')).toBeInTheDocument();
  });

  it('shows the promotion tier only while it runs', () => {
    const { rerender } = render(<PropertyCard property={home({ isPromoted: true, promotionTier: 'premium', promotionEndDate: Date.now() + DAY })} />);
    expect(screen.getByText('PROPERTY:MAP.TIERS.PREMIUM')).toBeInTheDocument();
    rerender(<PropertyCard property={home({ isPromoted: true, promotionTier: 'premium', promotionEndDate: Date.now() - DAY })} />);
    expect(screen.queryByText('PROPERTY:MAP.TIERS.PREMIUM')).toBeNull();
  });

  it('marks a luxury villa', () => {
    render(<PropertyCard property={home({ propertyType: 'luxury-villa' })} />);
    expect(screen.getByText('property:ui.propertyCard.luxuryVilla')).toBeInTheDocument();
  });

  it('shows a placeholder for a listing without an id or price', () => {
    render(<PropertyCard property={home({ id: '' })} />);
    expect(screen.queryByRole('article')).toBeNull();
  });
});

describe('what the card does', () => {
  it('opens the listing in a new tab with a mouse', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<PropertyCard property={home()} />);
    fireEvent.click(card());
    expect(open).toHaveBeenCalledWith('/en/property/p1', '_blank', 'noopener,noreferrer');
    expect(nav.navigate).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it('opens the listing in place on touch, handing the card copy over', () => {
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(pointer: coarse)', media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }) as MediaQueryList);
    const property = home();
    render(<PropertyCard property={property} />);
    fireEvent.click(card());
    expect(nav.remember).toHaveBeenCalledWith('p1');
    expect(nav.navigate).toHaveBeenCalledWith('/property/p1', { state: { property } });
    media.mockRestore();
  });

  it('saves the home, or asks a signed-out visitor to sign in', async () => {
    const property = home();
    const { rerender } = render(<PropertyCard property={property} />);
    fireEvent.click(screen.getByRole('button', { name: 'property:actions.addToFavorites' }));
    expect(saved.toggle).toHaveBeenCalledWith(property);
    expect(nav.navigate).not.toHaveBeenCalled();

    app.state = { ...app.state, isAuthenticated: false };
    rerender(<PropertyCard property={{ ...property }} />);
    fireEvent.click(screen.getByRole('button', { name: 'property:actions.addToFavorites' }));
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
    expect(saved.toggle).toHaveBeenCalledTimes(1);
  });

  it('tells the user when saving fails', async () => {
    saved.toggle.mockRejectedValueOnce(new Error('down'));
    const showToast = vi.fn();
    render(<PropertyCard property={home()} showToast={showToast} />);
    fireEvent.click(screen.getByRole('button', { name: 'property:actions.addToFavorites' }));
    await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith('property:ui.propertyCard.failedToSavePropertyPlease', 'error'));
  });

  // The comparison list moved from the app state into the comparison feature's store:
  // the same taps, read back from the store instead of the dispatched actions.
  it('adds to and removes from the comparison, up to 5 homes', () => {
    const showToast = vi.fn();
    render(<PropertyCard property={home()} showCompareButton showToast={showToast} />);
    fireEvent.click(screen.getByRole('button', { name: 'property:actions.addToCompare' }));
    expect(comparedIdsNow()).toEqual(['p1']);

    fireEvent.click(screen.getByRole('button', { name: 'property:actions.removeFromCompare' }));
    expect(comparedIdsNow()).toEqual([]);

    act(() => { for (const id of ['a', 'b', 'c', 'd', 'e']) compare.add(id); });
    fireEvent.click(screen.getByRole('button', { name: 'property:actions.addToCompare' }));
    expect(comparedIdsNow()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(showToast).toHaveBeenCalledWith('property:ui.propertyCard.youCanCompareAMaximum', 'error');
  });

  // Main's search-in-URL change: the card opens the buy page through `openSearch`, with
  // the city and country in the link (on top of the last search), not through app state.
  it("searches the listing's city", () => {
    render(<PropertyCard property={home()} />);
    fireEvent.click(screen.getByRole('button', { name: 'View all properties in Durrës' }));
    expect(app.updateSearchPageState).not.toHaveBeenCalled();
    expect(nav.navigate).toHaveBeenCalledWith('/search?q=Durr%C3%ABs&country=albania', { direction: 'back' });
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(app.dispatch);
});
