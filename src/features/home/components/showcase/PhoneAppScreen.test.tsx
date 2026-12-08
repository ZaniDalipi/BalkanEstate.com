import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { Property } from '@/types';
import { PhoneAppScreen } from './PhoneAppScreen';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_k: string, fallback?: string) => fallback ?? _k }) }));
vi.mock('@/config/mediaConfig', () => ({ optimizeImageUrl: (url: string) => url }));

const p = (id: string, title: string, listingType: 'sale' | 'rent') =>
  ({ id, title, listingType, status: 'active', imageUrl: `https://img/${id}.jpg`, price: 1000, city: 'Vlorë', country: 'Albania', beds: 2, baths: 1 }) as Property;
const listings = [p('a', 'Sea view flat', 'sale'), p('b', 'Studio to rent', 'rent')];

describe('PhoneAppScreen', () => {
  it('shows placeholders while the listings load', () => {
    const { container } = render(<PhoneAppScreen properties={[]} isLoading onOpenProperty={() => {}} onSearch={() => {}} />);
    expect(container.querySelectorAll('.animate-shimmer')).toHaveLength(2);
  });

  it('lists the real listings for sale, and rentals under Rent', () => {
    render(<PhoneAppScreen properties={listings} isLoading={false} onOpenProperty={() => {}} onSearch={() => {}} />);
    expect(screen.getByText('Sea view flat')).toBeTruthy();
    expect(screen.queryByText('Studio to rent')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Rent' }));
    expect(screen.getByText('Studio to rent')).toBeTruthy();
  });

  it('opens a tapped listing, and search from the search bar', () => {
    const open = vi.fn();
    const search = vi.fn();
    render(<PhoneAppScreen properties={listings} isLoading={false} onOpenProperty={open} onSearch={search} />);
    fireEvent.click(screen.getByRole('button', { name: /Sea view flat/ }));
    expect(open).toHaveBeenCalledWith(listings[0]);
    fireEvent.click(screen.getByRole('button', { name: /Search Balkans/ }));
    expect(search).toHaveBeenCalled();
  });

  it('offers no Rent tab when nothing is for rent', () => {
    render(<PhoneAppScreen properties={listings.slice(0, 1)} isLoading={false} onOpenProperty={() => {}} onSearch={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Rent' })).toBeNull();
  });
});
