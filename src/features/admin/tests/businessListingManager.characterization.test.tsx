/**
 * Characterization of the admin business-listing table before its load
 * became a query: the request per page and search, the table markup
 * (snapshot), pages, delete (asks first; the row and the count go down) and
 * the error lines.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const m = vi.hoisted(() => ({ getAdminBusinessListings: vi.fn(), deleteAdminBusinessListing: vi.fn(), confirm: vi.fn() }));
vi.mock('@/src/features/admin/data/businessListingAdminApi', () => ({
  getAdminBusinessListings: m.getAdminBusinessListings, deleteAdminBusinessListing: m.deleteAdminBusinessListing,
}));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: m.confirm }) }));

import BusinessListingManager from '@/src/features/admin/presentation/components/BusinessListingManager';

const cafe = {
  _id: 'b1', name: 'Sea Cafe', category: 'food_drink', city: 'Budva', country: 'Montenegro', listingType: 'business',
  views: 12, contactPhone: '+382 1', logoUrl: 'https://img.example.test/logo.jpg', owner: { name: 'Ana', email: 'ana@example.test' },
};
const plumber = { _id: 'b2', name: 'Fix It', category: 'home_services', city: 'Tirana', listingType: 'service' };
const lastParams = () => String(m.getAdminBusinessListings.mock.calls.at(-1)![0]);

// In case the screen reads a query cache: each render its own, no retries.
const render = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};

describe('BusinessListingManager (characterization)', () => {
  beforeEach(() => {
    Object.values(m).forEach(f => f.mockReset());
    m.getAdminBusinessListings.mockResolvedValue({ listings: [cafe, plumber], total: 17, totalPages: 2 });
    m.deleteAdminBusinessListing.mockResolvedValue({});
    m.confirm.mockResolvedValue(true);
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows the spinner, then the table for page 1 of 15', async () => {
    const { container } = render(<BusinessListingManager />);
    expect(screen.getByText('admin:ui.businessListingManager.loadingListings')).toBeTruthy();
    await screen.findByText('Sea Cafe');
    expect(lastParams()).toBe('page=1&limit=15');
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('typing a search asks for it; searching goes back to page 1', async () => {
    render(<BusinessListingManager />);
    await screen.findByText('Sea Cafe');
    fireEvent.click(screen.getAllByRole('button').at(-1)!);
    await waitFor(() => expect(lastParams()).toBe('page=2&limit=15'));
    await screen.findByText('Sea Cafe');
    fireEvent.change(screen.getByPlaceholderText('admin:ui.businessListingManager.searchByNameCity'), { target: { value: 'sea' } });
    await waitFor(() => expect(lastParams()).toBe('page=2&limit=15&search=sea'));
    await screen.findByText('Sea Cafe');
    fireEvent.click(screen.getByText('admin:ui.businessListingManager.search'));
    await waitFor(() => expect(lastParams()).toBe('page=1&limit=15&search=sea'));
  });

  it('the page buttons stop at the first and last page', async () => {
    render(<BusinessListingManager />);
    await screen.findByText('Sea Cafe');
    const [prev, next] = screen.getAllByRole('button').slice(-2) as HTMLButtonElement[];
    expect([prev.disabled, next.disabled]).toEqual([true, false]);
    fireEvent.click(next);
    await waitFor(() => expect(lastParams()).toBe('page=2&limit=15'));
    await screen.findByText('Sea Cafe');
    const [prev2, next2] = screen.getAllByRole('button').slice(-2) as HTMLButtonElement[];
    expect([prev2.disabled, next2.disabled]).toEqual([false, true]);
  });

  it('delete asks first, then takes the row away and lowers the count', async () => {
    m.confirm.mockResolvedValueOnce(false);
    render(<BusinessListingManager />);
    await screen.findByText('Sea Cafe');
    fireEvent.click(screen.getAllByTitle('admin:ui.businessListingManager.deleteListing')[0]);
    await waitFor(() => expect(m.confirm).toHaveBeenCalledTimes(1));
    expect(m.deleteAdminBusinessListing).not.toHaveBeenCalled();
    expect(m.confirm.mock.calls[0][0]).toMatchObject({ message: 'Are you sure you want to delete "Sea Cafe"? This action cannot be undone.', type: 'danger' });
    fireEvent.click(screen.getAllByTitle('admin:ui.businessListingManager.deleteListing')[0]);
    await screen.findByText('"Sea Cafe" deleted successfully');
    expect(m.deleteAdminBusinessListing).toHaveBeenCalledWith('b1');
    expect(screen.queryByText('Sea Cafe')).toBeNull();
    expect(screen.getByText(/^16 /)).toBeTruthy();
    expect(m.getAdminBusinessListings).toHaveBeenCalledTimes(1);
  });

  it('a failed delete says why, keeps the row, and can be dismissed', async () => {
    m.deleteAdminBusinessListing.mockRejectedValueOnce(new Error('Not allowed'));
    render(<BusinessListingManager />);
    await screen.findByText('Sea Cafe');
    fireEvent.click(screen.getAllByTitle('admin:ui.businessListingManager.deleteListing')[1]);
    await screen.findByText('Not allowed');
    expect(screen.getByText('Fix It')).toBeTruthy();
    fireEvent.click(screen.getByText('×'));
    expect(screen.queryByText('Not allowed')).toBeNull();
  });

  it('a failed load says why (or a general line) above the empty table', async () => {
    m.getAdminBusinessListings.mockRejectedValueOnce(new Error('Server down'));
    render(<BusinessListingManager />);
    await screen.findByText('Server down');
    expect(screen.getByText('admin:ui.businessListingManager.noBusinessListingsFound')).toBeTruthy();
    m.getAdminBusinessListings.mockRejectedValueOnce({});
    fireEvent.change(screen.getByPlaceholderText('admin:ui.businessListingManager.searchByNameCity'), { target: { value: 'x' } });
    await screen.findByText('Failed to fetch business listings');
  });
});
