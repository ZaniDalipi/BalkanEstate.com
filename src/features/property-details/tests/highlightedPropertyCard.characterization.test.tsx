/**
 * Characterization tests for the promoted (highlighted) listing card, written before the
 * P3-B6b split and kept unchanged after it: the photo autoplay (every 3 s, paused on
 * hover, stopped by a manual change), the tier badge, prices, and the open and favourite
 * actions. The test i18n mock returns keys.
 */
import React from 'react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types';

const app = vi.hoisted(() => ({ state: { isAuthenticated: true, user: { id: 'u1' } as unknown }, dispatch: vi.fn() }));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => app }));
const saved = vi.hoisted(() => ({ isSaved: false, toggle: vi.fn(async () => undefined) }));
vi.mock('@/src/features/saved', () => ({ useIsSavedHome: () => saved.isSaved, useToggleSavedHome: () => saved.toggle }));
const nav = vi.hoisted(() => ({ navigate: vi.fn(), remember: vi.fn() }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: nav.navigate, localizePath: (p: string) => `/en${p}` }));
vi.mock('@/src/features/map', () => ({ rememberOpenedProperty: nav.remember }));

import HighlightedPropertyCard from '../presentation/components/HighlightedPropertyCard';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const home = (extra: Partial<Property> = {}): Property => ({
  id: 'p1', sellerId: 's1', status: 'active', listingType: 'sale', title: 'Sea flat', price: 120_000,
  address: 'Rr. 1', city: 'Durrës', country: 'Albania', beds: 2, baths: 1, sqft: 60, yearBuilt: 2010,
  description: 'Bright', specialFeatures: [], materials: [], amenities: [], imageUrl: 'https://img.example/main.jpg',
  images: [{ url: 'https://img.example/1.jpg', tag: 'other' }, { url: 'https://img.example/2.jpg', tag: 'other' }, { url: 'https://img.example/3.jpg', tag: 'other' }],
  lat: 41.3, lng: 19.4, propertyType: 'apartment', createdAt: Date.now(), promotionTier: 'premium',
  seller: { type: 'agent', name: 'Sara', phone: '' },
  ...extra,
}) as Property;

const currentDot = () => screen.getAllByRole('button', { name: /^Image \d of/ }).findIndex(b => b.getAttribute('aria-current') === 'true');
const card = () => document.querySelector('.highlighted-property-card') as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  app.state = { isAuthenticated: true, user: { id: 'u1' } };
  saved.isSaved = false;
  saved.toggle.mockImplementation(async () => undefined);
});
afterEach(() => vi.useRealTimers());

describe('photo autoplay', () => {
  it('moves to the next photo every 3 seconds and wraps around', () => {
    render(<HighlightedPropertyCard property={home()} />);
    expect(currentDot()).toBe(0);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(currentDot()).toBe(1);
    act(() => { vi.advanceTimersByTime(6000); });
    expect(currentDot()).toBe(0);
  });

  it('pauses while hovered', () => {
    render(<HighlightedPropertyCard property={home()} />);
    fireEvent.mouseEnter(card());
    act(() => { vi.advanceTimersByTime(9000); });
    expect(currentDot()).toBe(0);
    fireEvent.mouseLeave(card());
    act(() => { vi.advanceTimersByTime(3000); });
    expect(currentDot()).toBe(1);
  });

  it('stops for good after a manual change (dot or swipe)', () => {
    render(<HighlightedPropertyCard property={home()} />);
    fireEvent.click(screen.getAllByRole('button', { name: /^Image \d of/ })[2]);
    expect(currentDot()).toBe(2);
    act(() => { vi.advanceTimersByTime(9000); });
    expect(currentDot()).toBe(2);
    expect(nav.navigate).not.toHaveBeenCalled();
  });

  it('swipes between photos', () => {
    render(<HighlightedPropertyCard property={home()} />);
    const area = screen.getAllByRole('img')[0].closest('.aspect-\\[4\\/3\\]') as HTMLElement;
    fireEvent.touchStart(area, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 100 }] });
    expect(currentDot()).toBe(1);
    fireEvent.touchStart(area, { touches: [{ clientX: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 200 }] });
    expect(currentDot()).toBe(0);
  });

  it('shows at most 3 dots and the count of the rest; no dots for one photo', () => {
    const images = Array.from({ length: 7 }, (_, i) => ({ url: `https://img.example/${i}.jpg`, tag: 'other' }));
    const { unmount } = render(<HighlightedPropertyCard property={home({ images } as Partial<Property>)} />);
    expect(screen.getAllByRole('button', { name: /^Image \d of 7$/ })).toHaveLength(3);
    expect(screen.getByText('+4')).toBeInTheDocument();
    unmount();
    render(<HighlightedPropertyCard property={home({ images: [] })} />);
    expect(screen.queryAllByRole('button', { name: /^Image \d of/ })).toHaveLength(0);
  });
});

describe('content', () => {
  it('shows the tier badge, price per m² and the seller', () => {
    render(<HighlightedPropertyCard property={home()} />);
    expect(screen.getByText('property:map.tiers.premium')).toBeInTheDocument();
    expect(screen.getByText(/property:ui\.highlightedPropertyCard\.perM/).textContent).toMatch(/2[.,]000/);
    expect(screen.getByText('property:seller.agent')).toBeInTheDocument();
  });

  it("shows a monthly rental's price per day, and nothing per day for a daily one", () => {
    const { unmount } = render(<HighlightedPropertyCard property={home({ listingType: 'rent', price: 900 })} />);
    expect(screen.getByText(/rental:perDay/).textContent).toMatch(/30/);
    unmount();
    render(<HighlightedPropertyCard property={home({ listingType: 'rent', price: 90, rentPeriod: 'daily' })} />);
    expect(screen.queryByText(/rental:perDay/)).toBeNull();
  });

  it('shows "by negotiation" instead of a price', () => {
    render(<HighlightedPropertyCard property={home({ isNegotiable: true })} />);
    expect(screen.getByText('property:byNegotiation')).toBeInTheDocument();
  });
});

describe('actions', () => {
  it('opens the listing in a new tab where links open in tabs (jsdom: not standalone)', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<HighlightedPropertyCard property={home()} />);
    fireEvent.click(screen.getByText('property:actions.viewDetails'));
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/^\/en\/property\//), '_blank', 'noopener,noreferrer');
    expect(nav.navigate).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it('asks a signed-out visitor to sign in before saving', () => {
    app.state = { isAuthenticated: false, user: null };
    render(<HighlightedPropertyCard property={home()} />);
    fireEvent.click(card().querySelector('button.top-2\\.5.right-2\\.5') as HTMLElement);
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
    expect(saved.toggle).not.toHaveBeenCalled();
  });

  it('saves, and shows a toast when saving fails', async () => {
    saved.toggle.mockRejectedValue(new Error('down'));
    const showToast = vi.fn();
    render(<HighlightedPropertyCard property={home()} showToast={showToast} />);
    await act(async () => { fireEvent.click(card().querySelector('button.top-2\\.5.right-2\\.5') as HTMLElement); });
    expect(saved.toggle).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }));
    expect(showToast).toHaveBeenCalledWith('property:ui.highlightedPropertyCard.failedToSavePropertyPlease', 'error');
    expect(nav.navigate).not.toHaveBeenCalled();
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(app.dispatch);
});
