/**
 * Characterization of the admin agent-request manager before its split: the
 * page and detail-window markup (snapshots, with dates made zone-neutral), the
 * requests it sends, search, paging and the status, outcome and notes updates.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render as rtlRender, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AgentRequest } from '@/src/features/admin/domain/agentRequest';

const api = vi.hoisted(() => ({
  getAgentRequestPage: vi.fn(),
  getAgentRequestStats: vi.fn(),
  updateAgentRequest: vi.fn(),
}));
vi.mock('@/src/features/admin/data/agentRequestAdminApi', () => api);

import AgentRequestManager from '@/src/features/admin/presentation/components/AgentRequestManager';

// The list and the counts are queries: each render gets its own cache, without retries.
const render = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};

const CREATED = '2026-03-10T12:00:00.000Z';
const DONE = '2026-03-12T12:00:00.000Z';
const req = (over: Partial<AgentRequest>): AgentRequest => ({
  _id: 'r1', email: 'ana@example.test', phone: '+38269111222', location: 'Budva',
  propertyDescription: 'Two-bedroom flat near the sea', status: 'pending', outcome: undefined,
  assignedAgents: [{ _id: 'a1', agentId: 'AG-1', userId: { name: 'Agent Bo', email: 'bo@example.test' } }, { _id: 'a2', agentId: 'AG-2' }],
  notes: 'Called once', emailsSent: 2, createdAt: CREATED, updatedAt: CREATED, ...over,
});
const rows = [
  req({}),
  req({ _id: 'r2', email: 'marko@example.test', phone: '+38160333444', location: 'Novi Sad', status: 'completed', outcome: 'not_interested', assignedAgents: [], emailsSent: 0, completedAt: DONE, notes: undefined }),
];
const stats = { total: 12, byStatus: { pending: 5, no_response: 1, completed: 6 }, byOutcome: {}, successRate: 42, avgEmailsSent: 1.5, totalEmailsSent: 30, topLocations: [{ _id: 'Budva', count: 4 }] };

const zoneFree = (html: string) => [CREATED, DONE].reduce((s, d) => s
  .split(new Date(d).toLocaleString()).join(`<time ${d}>`)
  .split(new Date(d).toLocaleDateString()).join(`<date ${d}>`), html);

beforeEach(() => {
  api.getAgentRequestPage.mockResolvedValue({ agentRequests: rows, pagination: { pages: 3 } });
  api.getAgentRequestStats.mockResolvedValue({ stats });
  api.updateAgentRequest.mockResolvedValue({});
});
afterEach(() => vi.clearAllMocks());

const open = async () => {
  const view = render(<AgentRequestManager />);
  await screen.findByText('marko@example.test');
  return view;
};
const lastParams = () => String(api.getAgentRequestPage.mock.calls.at(-1)?.[0]);

describe('AgentRequestManager (characterization)', () => {
  it('loads page 1 of 20 with the counts, and renders the list', async () => {
    const { container } = await open();
    expect(lastParams()).toBe('page=1&limit=20');
    expect(api.getAgentRequestStats).toHaveBeenCalledTimes(1);
    expect(zoneFree(container.innerHTML)).toMatchSnapshot();
  });

  it('an empty list and a failed load', async () => {
    api.getAgentRequestPage.mockResolvedValueOnce({});
    api.getAgentRequestStats.mockResolvedValueOnce({ stats: null });
    const { container } = render(<AgentRequestManager />);
    await screen.findByText('agentConnections.noRequests');
    expect(container.innerHTML).toMatchSnapshot();
    api.getAgentRequestPage.mockRejectedValueOnce(new Error('500'));
    render(<AgentRequestManager />);
    await screen.findByText('admin:ui.agentRequestManager.failedToLoadAgentRequests');
  });

  it('search filters the loaded rows by email, phone or place; the status filter and paging reload', async () => {
    await open();
    const search = screen.getByPlaceholderText('agentConnections.searchPlaceholder');
    fireEvent.change(search, { target: { value: 'NOVI' } });
    expect(screen.queryByText('ana@example.test')).toBeNull();
    fireEvent.change(search, { target: { value: '111' } });
    expect(screen.queryByText('marko@example.test')).toBeNull();
    fireEvent.change(search, { target: { value: '' } });

    fireEvent.change(screen.getByDisplayValue('agentConnections.allStatus'), { target: { value: 'completed' } });
    await waitFor(() => expect(lastParams()).toBe('page=1&limit=20&status=completed'));
    fireEvent.click(screen.getByText('table.next'));
    await waitFor(() => expect(lastParams()).toBe('page=2&limit=20&status=completed'));
    expect((screen.getByText('table.previous') as HTMLButtonElement).disabled).toBe(false);
    // The counts do not depend on the page or filter, so they are not asked again (was 3: once per load).
    expect(api.getAgentRequestStats).toHaveBeenCalledTimes(1);
  });

  it('the detail window: markup, status change, then outcome and notes saved', async () => {
    await open();
    fireEvent.click(screen.getAllByTitle('admin:ui.agentRequestManager.viewDetails')[0]);
    expect(zoneFree(document.body.innerHTML)).toMatchSnapshot();
    const dialog = screen.getByText('agentConnections.requestDetails').closest('div.bg-white') as HTMLElement;
    expect(within(dialog).getByDisplayValue('Called once')).toBeTruthy();

    fireEvent.change(within(dialog).getByDisplayValue('filters.pending'), { target: { value: 'contacted' } });
    await screen.findByText('notifications.updated');
    expect(api.updateAgentRequest).toHaveBeenCalledWith('r1', { status: 'contacted' });
    expect(screen.queryByText('agentConnections.requestDetails')).toBeNull();

    fireEvent.click(screen.getAllByTitle('admin:ui.agentRequestManager.viewDetails')[1]);
    fireEvent.change(screen.getByDisplayValue('agentConnections.outcomeNotInterested'), { target: { value: 'success' } });
    fireEvent.change(screen.getByPlaceholderText('agentConnections.addNotesPlaceholder'), { target: { value: 'Signed' } });
    fireEvent.click(screen.getByText('form.save'));
    await waitFor(() => expect(api.updateAgentRequest).toHaveBeenLastCalledWith('r2', { outcome: 'success', notes: 'Signed' }));
  });

  it('a failed update shows the error and keeps the window open', async () => {
    api.updateAgentRequest.mockRejectedValueOnce(new Error('500'));
    await open();
    fireEvent.click(screen.getAllByTitle('admin:ui.agentRequestManager.viewDetails')[0]);
    fireEvent.click(screen.getByText('form.save'));
    await screen.findByText('errors.updateFailed');
    expect(screen.getByText('agentConnections.requestDetails')).toBeTruthy();
    fireEvent.click(screen.getByText('confirmations.cancel'));
    expect(screen.queryByText('agentConnections.requestDetails')).toBeNull();
  });
});
