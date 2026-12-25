/**
 * Characterization of the listing's info column before its split: the markup
 * of a full sale listing, a negotiable rental plot, a price rise, a sold
 * listing and a luxury villa (snapshots), the city and country links, the
 * directions menu and the floor-plan button. The shared test i18n renders
 * translation keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';

const m = vi.hoisted(() => ({ openSearch: vi.fn(), openExternalUrl: vi.fn() }));
vi.mock('@/src/features/search', () => ({ openSearch: m.openSearch }));
vi.mock('@/src/shared/utils/pwa', async (orig) => ({ ...(await orig<object>()), openExternalUrl: m.openExternalUrl }));

import { PropertyInfo } from '@/src/features/property-details/presentation/components/listing/PropertyInfo';

const DAY = 86_400_000;
const listing = (overrides: Partial<Property>): Property => ({
  id: 'p1', sellerId: 's1', status: 'active', title: 'Sea view flat', propertyId: 'BE-1001',
  price: 180000, address: 'Rruga 1', city: 'Durrës', country: 'Albania',
  sqft: 95, yearBuilt: 2018, description: 'Bright flat.\nTwo lines.',
  specialFeatures: [], materials: [], amenities: [], images: [],
  imageUrl: 'https://example.com/a.jpg', lat: 41.3, lng: 19.45,
  seller: { type: 'private', name: 'Seller', phone: '' },
  propertyType: 'apartment', listingType: 'sale',
  createdAt: 1, lastRenewed: 1, views: 0, saves: 0, inquiries: 0,
  ...overrides,
} as Property);

const full = listing({
  originalPrice: 200000, beds: 2, baths: 1, livingRooms: 1, kitchens: 1, floorNumber: 3,
  furnishing: 'semi-furnished', heatingType: 'heat-pump', condition: 'needs-renovation', viewType: 'sea',
  energyRating: 'B', orientation: 'south',
  floorplans: [{ url: 'https://img.example.test/f1.jpg', label: 'Ground' }, { url: 'https://img.example.test/f2.jpg' }],
  specialFeatures: ['Fireplace'], materials: ['Stone'], amenities: ['#parking', 'wifi'],
  hasBalcony: true, hasGarden: false, hasElevator: true, hasSecurity: false, hasAirConditioning: true, hasPool: false, petsAllowed: true,
  distanceToCenter: 1.25, distanceToSea: 0.3, distanceToSchool: 2, distanceToHospital: 4.04,
  visitAvailability: { enabled: true, days: [1, 3, 5], startTime: '10:00', endTime: '16:00', slotDurationMinutes: 30, notes: 'Ring twice' },
} as Partial<Property>);

describe('PropertyInfo (characterization)', () => {
  beforeEach(() => Object.values(m).forEach(f => f.mockReset()));
  afterEach(() => vi.useRealTimers());

  it('a full sale listing', () => {
    const { container } = render(<PropertyInfo property={full} onOpenFloorPlan={vi.fn()} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a negotiable rental plot with no coordinates, area or extras', () => {
    const { container } = render(<PropertyInfo onOpenFloorPlan={vi.fn()} property={listing({
      propertyType: 'land', listingType: 'rent', rentPeriod: 'weekly', isNegotiable: true, lat: 0, lng: 0, sqft: 0, title: '', propertyId: undefined,
    } as Partial<Property>)} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a price rise, a sold listing, a daily rental, a luxury villa and an unknown type', () => {
    const now = Date.now();
    const { container, rerender } = render(<PropertyInfo onOpenFloorPlan={vi.fn()} property={listing({
      originalPrice: 150000, priceIntervals: [{ price: 165000, startDate: now - DAY }], status: 'sold',
    } as Partial<Property>)} />);
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<PropertyInfo onOpenFloorPlan={vi.fn()} property={listing({ propertyType: 'luxury-villa', listingType: 'rent', rentPeriod: 'daily', visitAvailability: { enabled: false, days: [], startTime: '', endTime: '', slotDurationMinutes: 0 } } as Partial<Property>)} />);
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<PropertyInfo onOpenFloorPlan={vi.fn()} property={listing({ propertyType: 'other' as Property['propertyType'], listingType: 'rent', floorplanUrl: 'https://img.example.test/one.jpg' } as Partial<Property>)} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('the city and country links open the search', () => {
    render(<PropertyInfo property={full} onOpenFloorPlan={vi.fn()} />);
    fireEvent.click(screen.getByText('Durrës'));
    fireEvent.click(screen.getByText('Albania'));
    expect(m.openSearch.mock.calls).toEqual([[{ query: 'Durrës', country: 'albania' }], [{ query: '', country: 'albania' }]]);
  });

  it('an unknown country searches everywhere', () => {
    render(<PropertyInfo property={listing({ country: 'Atlantis' })} onOpenFloorPlan={vi.fn()} />);
    fireEvent.click(screen.getByText('Atlantis'));
    expect(m.openSearch).toHaveBeenCalledWith({ query: '', country: 'any' });
  });

  it('directions: the menu offers three apps, opens one and closes; a tap outside closes it', () => {
    const { container } = render(<PropertyInfo property={full} onOpenFloorPlan={vi.fn()} />);
    const toggle = screen.getByRole('button', { name: 'actions.getDirections' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(screen.getAllByRole('menuitem').map(b => b.textContent)).toEqual(['Google Maps', 'Apple Maps', 'Waze']);
    fireEvent.click(screen.getByText('Waze'));
    expect(m.openExternalUrl).toHaveBeenCalledWith('https://waze.com/ul?ll=41.3,19.45&navigate=yes');
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(toggle);
    fireEvent.click(container.querySelector('.fixed.inset-0.z-40')!);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('with no coordinates the apps get the written address', () => {
    render(<PropertyInfo property={listing({ lat: 0, lng: 0 })} onOpenFloorPlan={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'actions.getDirections' }));
    fireEvent.click(screen.getByText('Google Maps'));
    fireEvent.click(screen.getByRole('button', { name: 'actions.getDirections' }));
    fireEvent.click(screen.getByText('Waze'));
    expect(m.openExternalUrl.mock.calls).toEqual([
      ['https://www.google.com/maps/dir/?api=1&destination=Rruga%201%2C%20Durr%C3%ABs%2C%20Albania'],
      ['https://waze.com/ul?q=Rruga%201%2C%20Durr%C3%ABs%2C%20Albania&navigate=yes'],
    ]);
  });

  it('the floor-plan button opens the plan', () => {
    const onOpenFloorPlan = vi.fn();
    render(<PropertyInfo property={full} onOpenFloorPlan={onOpenFloorPlan} />);
    fireEvent.click(screen.getByText('details.viewFloorPlan'));
    expect(onOpenFloorPlan).toHaveBeenCalledTimes(1);
  });
});
