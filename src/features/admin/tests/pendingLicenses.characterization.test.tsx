/**
 * Characterization of the pending-licence screen before its load became a
 * query: the spinner, the list markup (snapshot), approve and reject (with
 * the reason prompt) taking the row away, and the error line with Dismiss.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const api = vi.hoisted(() => ({ getPendingLicenses: vi.fn(), approveLicense: vi.fn(), rejectLicense: vi.fn() }));
vi.mock('@/src/features/admin/data/licenseAdminApi', () => api);

import PendingLicenses from '@/src/features/admin/presentation/components/PendingLicenses';

const agent = (id: string, name: string, over: object = {}) => ({
  agentId: `ag-${id}`, licenseNumber: `LIC-${id}`, licenseCountry: 'Montenegro', licenseStatus: 'pending', agencyName: '',
  createdAt: '', updatedAt: '', userId: { _id: id, name, email: `${name.toLowerCase()}@example.test`, country: 'Montenegro', city: 'Budva' }, ...over,
});
const agents = [agent('u1', 'Ana'), agent('u2', 'Bo', { licenseCountry: '', userId: { _id: 'u2', name: 'Bo', email: 'bo@example.test' } })];

// In case the screen reads a query cache: each render its own, no retries.
const render = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};

describe('PendingLicenses (characterization)', () => {
  beforeEach(() => {
    api.getPendingLicenses.mockResolvedValue({ count: 2, agents });
    api.approveLicense.mockResolvedValue({});
    api.rejectLicense.mockResolvedValue({});
  });
  afterEach(() => { vi.clearAllMocks(); vi.restoreAllMocks(); });

  it('shows a spinner, then the agents', async () => {
    const { container } = render(<PendingLicenses />);
    expect(container.querySelector('.animate-spin')).toBeTruthy();
    await screen.findByText('Ana');
    expect(api.getPendingLicenses).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an empty queue', async () => {
    api.getPendingLicenses.mockResolvedValueOnce({ count: 0, agents: [] });
    render(<PendingLicenses />);
    await screen.findByText('pendingLicenses.empty');
  });

  it('approve takes the row away; a failure says so and can be dismissed', async () => {
    api.approveLicense.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('x'));
    render(<PendingLicenses />);
    await screen.findByText('Ana');
    fireEvent.click(screen.getAllByText('pendingLicenses.approve')[0]);
    await waitFor(() => expect(screen.queryByText('Ana')).toBeNull());
    expect(api.approveLicense).toHaveBeenCalledWith('u1');
    fireEvent.click(screen.getByText('pendingLicenses.approve'));
    await screen.findByText('admin:ui.pendingLicenses.failedToApproveLicense');
    expect(screen.getByText('Bo')).toBeTruthy();
    fireEvent.click(screen.getByText('admin:ui.pendingLicenses.dismiss'));
    expect(screen.queryByText('admin:ui.pendingLicenses.failedToApproveLicense')).toBeNull();
  });

  it('reject asks for a reason, sends it (or nothing) and takes the row away', async () => {
    const prompt = vi.spyOn(window, 'prompt').mockReturnValueOnce('Expired').mockReturnValueOnce('');
    render(<PendingLicenses />);
    await screen.findByText('Ana');
    fireEvent.click(screen.getAllByText('pendingLicenses.reject')[1]);
    await waitFor(() => expect(screen.queryByText('Bo')).toBeNull());
    expect(api.rejectLicense).toHaveBeenCalledWith('u2', 'Expired');
    fireEvent.click(screen.getByText('pendingLicenses.reject'));
    await waitFor(() => expect(screen.queryByText('Ana')).toBeNull());
    expect(api.rejectLicense).toHaveBeenLastCalledWith('u1', undefined);
    expect(prompt).toHaveBeenCalledWith('pendingLicenses.rejectReason');
  });

  it('a failed reject keeps the row', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue(null);
    api.rejectLicense.mockRejectedValueOnce(new Error('x'));
    render(<PendingLicenses />);
    await screen.findByText('Ana');
    fireEvent.click(screen.getAllByText('pendingLicenses.reject')[0]);
    await screen.findByText('admin:ui.pendingLicenses.failedToRejectLicense');
    expect(screen.getByText('Ana')).toBeTruthy();
  });

  it('a failed load says so above the empty queue', async () => {
    api.getPendingLicenses.mockRejectedValueOnce(new Error('x'));
    render(<PendingLicenses />);
    await screen.findByText('admin:ui.pendingLicenses.failedToLoadPendingLicenses');
    expect(screen.getByText('pendingLicenses.empty')).toBeTruthy();
    fireEvent.click(screen.getByText('admin:ui.pendingLicenses.dismiss'));
    expect(screen.queryByText('admin:ui.pendingLicenses.failedToLoadPendingLicenses')).toBeNull();
  });
});
