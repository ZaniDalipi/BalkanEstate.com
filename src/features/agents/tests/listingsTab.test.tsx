/** The listings tab on the agent profile: search narrows the grids; a search with no match offers to clear it. */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';
import ListingsTab from '@/src/features/agents/presentation/components/tabs/listings/ListingsTab';

vi.mock('@/src/features/property-details', () => ({
  PropertyCard: ({ property }: { property: Property }) => <div>card {property.title}</div>,
  PropertyCardSkeleton: () => <div>loading card</div>,
}));

const prop = (id: string, title: string, extra: Partial<Property> = {}) => ({ id, title, city: 'Tirana', status: 'active', ...extra }) as Property;
const renderTab = (loading = false) => render(
  <ListingsTab
    firstName="Arta"
    activeListings={[prop('1', 'Sea view flat'), prop('2', 'City loft', { listingType: 'rent' })]}
    soldProperties={[prop('3', 'Old villa', { status: 'sold' })]}
    rentedProperties={[]}
    loading={loading}
    onSearchAllProperties={vi.fn()}
  />,
);

describe('agent profile: listings tab', () => {
  it('shows placeholders while the listings load', () => {
    renderTab(true);
    expect(screen.getAllByText('loading card')).toHaveLength(2);
  });

  it('search narrows every grid', () => {
    renderTab();
    expect(screen.getByText('card Sea view flat')).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'villa' } });
    expect(screen.queryByText('card Sea view flat')).toBeNull();
    expect(screen.getByText('card Old villa')).toBeTruthy();
  });

  it('the sale/rent filter keeps only that kind', () => {
    renderTab();
    fireEvent.click(screen.getByText(/profilePage.listingsTab.forRent|For Rent/));
    expect(screen.getByText('card City loft')).toBeTruthy();
    expect(screen.queryByText('card Sea view flat')).toBeNull();
  });

  it('a search with no match can be cleared from the answer', () => {
    renderTab();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'castle' } });
    const clear = screen.getAllByText(/profilePage.listingsTab.clearSearch|Clear search/).find(el => el.tagName === 'BUTTON')!;
    fireEvent.click(clear);
    expect(screen.getByText('card Sea view flat')).toBeTruthy();
  });
});
