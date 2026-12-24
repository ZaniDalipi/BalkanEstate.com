/**
 * Characterization tests for LuxuryVillaCard, written before the P3-B6d split and kept
 * unchanged after it: the image carousel (arrows, dots, swipe, vertical drag ignored, a swipe
 * not opening the listing), opening the listing, favourites for guests and members, the
 * amenity chips (at most 5), the badges, and the booking button.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';

const h = vi.hoisted(() => ({
  navigate: vi.fn(), dispatch: vi.fn(), toggle: vi.fn(), remember: vi.fn(),
  auth: false, saved: false,
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: h.auth, currentUser: null }, dispatch: h.dispatch }),
}));
vi.mock('@/src/features/saved', () => ({
  useIsSavedHome: () => h.saved,
  useToggleSavedHome: () => h.toggle,
}));
vi.mock('@/src/features/map', () => ({ rememberOpenedProperty: (...a: unknown[]) => h.remember(...a) }));
vi.mock('@/src/app/router/navigation', () => ({
  navigate: (...a: unknown[]) => h.navigate(...a),
  localizePath: (p: string) => p,
}));
vi.mock('@/shared/utils/pwa', () => ({ shouldOpenInNewTab: () => false }));
vi.mock('@/src/shared/components/ui/PropertyImage', () => ({
  default: ({ src }: { src?: string }) => <img data-testid="layer" src={src} alt="" />,
}));
vi.mock('../presentation/components/VillaBookingModal', () => ({
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div role="dialog">booking</div> : null),
}));

const translate = (key: string, fallback?: unknown, opts?: Record<string, unknown>) => {
  const text = typeof fallback === 'string' ? fallback : key;
  const vars = (typeof fallback === 'object' ? fallback : opts) as Record<string, unknown> | undefined;
  return vars ? text.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? '')) : text;
};
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: translate, i18n: { language: 'en' } }) }));

import LuxuryVillaCard from '../presentation/components/LuxuryVillaCard';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const villa = (overrides: Partial<Property> = {}) => ({
  id: 'abc123456789', title: 'Sea Villa', city: 'Budva', country: 'Montenegro', price: 400,
  listingType: 'rent', propertyType: 'luxury-villa', status: 'active', beds: 4, baths: 3, sqft: 250,
  imageUrl: 'https://img/1.jpg',
  images: [{ url: 'https://img/2.jpg' }, { url: 'https://img/3.jpg' }, { url: 'https://img/1.jpg' }],
  ...overrides,
}) as unknown as Property;

const card = () => screen.getByRole('link');
const currentDot = () => screen.getAllByRole('button', { name: /Go to image/ }).findIndex(b => b.getAttribute('aria-current') === 'true');

beforeEach(() => {
  h.navigate.mockReset(); h.dispatch.mockReset(); h.toggle.mockReset(); h.remember.mockReset();
  h.auth = false; h.saved = false;
});

describe('LuxuryVillaCard', () => {
  it('pages through unique images with the arrows and dots, wrapping round', () => {
    render(<LuxuryVillaCard property={villa()} />);
    expect(screen.getAllByRole('button', { name: /Go to image/ })).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }));
    expect(currentDot()).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(currentDot()).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Go to image 2' }));
    expect(currentDot()).toBe(1);
    expect(h.navigate).not.toHaveBeenCalled();
  });

  it('caps the gallery at 6 images and shows no controls for one image', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ url: `https://img/x${i}.jpg` }));
    const { unmount } = render(<LuxuryVillaCard property={villa({ images: many } as Partial<Property>)} />);
    expect(screen.getAllByRole('button', { name: /Go to image/ })).toHaveLength(6);
    unmount();
    render(<LuxuryVillaCard property={villa({ images: [] } as Partial<Property>)} />);
    expect(screen.queryByRole('button', { name: /Go to image/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next image' })).toBeNull();
  });

  it('swipes horizontally, ignores a vertical drag, and a swipe does not open the listing', () => {
    render(<LuxuryVillaCard property={villa()} />);
    fireEvent.touchStart(card(), { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(card(), { changedTouches: [{ clientX: 120, clientY: 110 }] });
    expect(currentDot()).toBe(1);
    fireEvent.click(card());
    expect(h.navigate).not.toHaveBeenCalled();

    fireEvent.touchStart(card(), { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(card(), { changedTouches: [{ clientX: 140, clientY: 20 }] });
    expect(currentDot()).toBe(1);
    fireEvent.click(card());
    expect(h.navigate).toHaveBeenCalledTimes(1);
  });

  it('opens the listing on click and Enter, remembering it for the map', () => {
    render(<LuxuryVillaCard property={villa()} />);
    fireEvent.click(card());
    expect(h.remember).toHaveBeenCalledWith('abc123456789');
    const [path, opts] = h.navigate.mock.calls[0];
    expect(String(path)).toContain('/property/');
    expect(opts).toEqual({ state: { property: expect.objectContaining({ id: 'abc123456789' }) } });
    fireEvent.keyDown(card(), { key: 'Enter' });
    expect(h.navigate).toHaveBeenCalledTimes(2);
  });

  it('asks a guest to sign in and saves for a member, without opening the listing', () => {
    const { rerender } = render(<LuxuryVillaCard property={villa()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add to favourites' }));
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
    h.auth = true; h.saved = true;
    rerender(<LuxuryVillaCard property={villa({ title: 'Sea Villa ' } as Partial<Property>)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove from favourites' }));
    expect(h.toggle).toHaveBeenCalledTimes(1);
    expect(h.navigate).not.toHaveBeenCalled();
  });

  it('shows at most five amenity chips, in order', () => {
    render(<LuxuryVillaCard property={villa({
      hasPool: true, hasGarden: true, amenities: ['Finnish Sauna', null, 'Wine cellar', 'panoramic terrace'],
      breakfastIncluded: true, towelsIncluded: true,
    } as unknown as Partial<Property>)} />);
    for (const label of ['Pool', 'Garden', 'Sauna', 'Wine Cellar', 'Panoramic']) expect(screen.getByText(label)).toBeTruthy();
    expect(screen.queryByText('Breakfast')).toBeNull();
  });

  it('marks the market and status, the beachfront view, and the per-night price', () => {
    const { unmount } = render(<LuxuryVillaCard property={villa({ viewType: 'sea', cancellationPolicy: 'strict', checkInTime: '15:00', checkOutTime: '11:00' } as Partial<Property>)} />);
    expect(screen.getByText('For Rent')).toBeTruthy();
    expect(screen.getByText('Beachfront')).toBeTruthy();
    expect(screen.getByText('/ night')).toBeTruthy();
    expect(screen.getByText(/Strict policy/)).toBeTruthy();
    expect(screen.getByText(/15:00–11:00/)).toBeTruthy();
    unmount();
    render(<LuxuryVillaCard property={villa({ listingType: 'sale', status: 'sold', isNegotiable: true, viewType: 'mountain' } as Partial<Property>)} />);
    expect(screen.getByText('For Sale')).toBeTruthy();
    expect(screen.getByText('Sold')).toBeTruthy();
    expect(screen.getByText('Mountain')).toBeTruthy();
    expect(screen.getByText('By Negotiation')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Request Details' })).toBeNull();
  });

  it('opens the booking request from the button without opening the listing', () => {
    render(<LuxuryVillaCard property={villa()} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Request to Book' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(h.navigate).not.toHaveBeenCalled();
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
