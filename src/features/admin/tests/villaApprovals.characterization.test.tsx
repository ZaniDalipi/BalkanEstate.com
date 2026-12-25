/**
 * Characterization of the villa approval screen before its load became a
 * query: the tabs and what each asks for, the list markup (snapshot), approve
 * and reject (the row leaves, then the tab reloads), the "first N of M" line
 * and the error lines.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const api = vi.hoisted(() => ({ getVillaApprovals: vi.fn(), approveVilla: vi.fn(), rejectVilla: vi.fn() }));
vi.mock('@/src/features/admin/data/listingApprovalApi', () => api);
// A stable translator, as react-i18next gives one in the app (the shared test
// mock makes a new one per render, which the screen's load depends on).
vi.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t, i18n: { language: 'en' } }) };
});

import VillaApprovals from '@/src/features/admin/presentation/components/VillaApprovals';

const villa = (id: string, over: object = {}) => ({
  _id: id, title: `Villa ${id}`, city: 'Budva', country: 'Montenegro', price: 1250000, isNegotiable: false,
  imageUrl: `https://img.example.test/${id}.jpg`, sellerId: { name: 'Seller S', email: 's@example.test' }, ...over,
});
const pending = [villa('v1'), villa('v2', { title: '', country: '', isNegotiable: true, sellerId: 'x', imageUrl: '' })];

// In case the screen reads a query cache: each render its own, no retries.
const render = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};

describe('VillaApprovals (characterization)', () => {
  beforeEach(() => {
    api.getVillaApprovals.mockImplementation(async (status: string) =>
      status === 'pending' ? { count: 7, status, villas: pending, hasMore: true }
        : status === 'rejected' ? { count: 1, status, villas: [villa('v9', { villaApprovalReason: 'Blurry photos' })] }
          : { status, villas: [] });
    api.approveVilla.mockResolvedValue({});
    api.rejectVilla.mockResolvedValue({});
  });
  afterEach(() => { vi.clearAllMocks(); vi.restoreAllMocks(); });

  it('opens on pending: spinner, then the rows with the count and the "first N" line', async () => {
    const { container } = render(<VillaApprovals />);
    expect(container.querySelector('.animate-spin')).toBeTruthy();
    await screen.findByText('Villa v1');
    expect(api.getVillaApprovals).toHaveBeenCalledWith('pending');
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('the other tabs ask for their status', async () => {
    const { container } = render(<VillaApprovals />);
    await screen.findByText('Villa v1');
    fireEvent.click(screen.getByText('admin:villas.rejected'));
    await screen.findByText('Villa v9');
    expect(api.getVillaApprovals).toHaveBeenLastCalledWith('rejected');
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('admin:villas.approved'));
    await screen.findByText('admin:villas.empty');
    expect(api.getVillaApprovals).toHaveBeenLastCalledWith('approved');
  });

  it('approve: the row leaves and the tab reloads', async () => {
    render(<VillaApprovals />);
    await screen.findByText('Villa v1');
    api.getVillaApprovals.mockResolvedValueOnce({ count: 6, status: 'pending', villas: [pending[1]] });
    fireEvent.click(screen.getAllByText('admin:villas.approve')[0]);
    await waitFor(() => expect(screen.queryByText('Villa v1')).toBeNull());
    expect(api.approveVilla).toHaveBeenCalledWith('v1');
    await waitFor(() => expect(api.getVillaApprovals).toHaveBeenCalledTimes(2));
    await screen.findByText('admin:villas.untitled');
  });

  it('reject sends the reason, or none', async () => {
    vi.spyOn(window, 'prompt').mockReturnValueOnce('Blurry').mockReturnValueOnce(null);
    render(<VillaApprovals />);
    await screen.findByText('Villa v1');
    fireEvent.click(screen.getAllByText('admin:villas.reject')[0]);
    await waitFor(() => expect(api.rejectVilla).toHaveBeenCalledWith('v1', 'Blurry'));
    await screen.findByText('Villa v1');
    fireEvent.click(screen.getAllByText('admin:villas.reject')[1]);
    await waitFor(() => expect(api.rejectVilla).toHaveBeenLastCalledWith('v2', undefined));
  });

  it('a failed action keeps the row and says so', async () => {
    api.approveVilla.mockRejectedValueOnce(new Error('x'));
    render(<VillaApprovals />);
    await screen.findByText('Villa v1');
    fireEvent.click(screen.getAllByText('admin:villas.approve')[0]);
    await screen.findByText('admin:villas.approveError');
    expect(screen.getByText('Villa v1')).toBeTruthy();
    expect(api.getVillaApprovals).toHaveBeenCalledTimes(1);
  });

  it('a failed load says so', async () => {
    api.getVillaApprovals.mockRejectedValueOnce(new Error('x'));
    render(<VillaApprovals />);
    await screen.findByText('admin:villas.loadError');
    expect(screen.getByText('admin:villas.empty')).toBeTruthy();
  });
});
