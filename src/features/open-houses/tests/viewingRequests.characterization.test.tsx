/**
 * Characterization tests for the seller's viewing requests (My Account →
 * Viewing Requests), written before the P3-B5c move and kept unchanged after
 * it: the list and its status filter, and the approve / decline / complete
 * requests with the counts that follow. The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import ViewingRequestsTab from '@/src/features/open-houses/presentation/components/ViewingRequestsTab';

vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn() }));

const inDays = (n: number) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n)).toISOString();
};
const property = (id: string, title?: string) => ({ _id: id, title, propertyType: 'apartment', city: 'Tirana', country: 'Albania', imageUrl: 'https://cdn.example.test/p.webp' });
const VIEWINGS = [
  { id: 'v1', property: property('p1', 'Sea flat'), visitorName: 'Vera', visitorEmail: 'vera@example.test', visitorPhone: '+355691', visitorMessage: 'Morning please', date: inDays(1), timeSlot: '10:00', status: 'pending', createdAt: inDays(-3) },
  { id: 'v2', property: property('p2'), visitorName: 'Gent', visitorEmail: 'gent@example.test', date: inDays(3), timeSlot: '14:00', status: 'confirmed', createdAt: inDays(-2) },
  { id: 'v3', property: property('p3', 'Old house'), visitorName: 'Ilir', visitorEmail: 'ilir@example.test', date: inDays(-5), timeSlot: '09:00', status: 'cancelled', cancelReason: 'Sold', createdAt: inDays(-9) },
];
const COUNTS = { pending: 1, confirmed: 1, cancelled: 1, completed: 0, total: 3 };

type Sent = { method: string; path: string; search: string; body: unknown };
let sent: Sent[] = [];
let failList = false;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  failList = false;
  vi.mocked(navigate).mockClear();
  vi.spyOn(tokenService, 'getAccessToken').mockReturnValue('test-token');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    sent.push({ method, path, search: url.search, body: typeof init?.body === 'string' ? JSON.parse(init.body) : null });
    if (path === '/viewings/seller') {
      if (failList) return json({ message: 'Viewings are resting' }, 500);
      const status = url.searchParams.get('status');
      return json({ viewings: status ? VIEWINGS.filter(v => v.status === status) : VIEWINGS, counts: COUNTS });
    }
    if (path.startsWith('/viewings/') && method === 'PATCH') {
      if (path === '/viewings/v2/status') return json({ message: 'Too late to change' }, 409);
      return json({ success: true });
    }
    return json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderTab = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ViewingRequestsTab />
  </QueryClientProvider>,
);
const lists = () => sent.filter(r => r.method === 'GET' && r.path === '/viewings/seller');
const filterButton = (label: string) => screen.getAllByRole('button').find(b => b.textContent?.startsWith(label))!;
const card = (text: string) => screen.getByText(text).closest('div.rounded-2xl') as HTMLElement;

describe('the list', () => {
  it('asks for the latest fifty and shows each request', async () => {
    renderTab();
    expect(await screen.findByText('Sea flat')).toBeInTheDocument();
    expect(new URLSearchParams(lists()[0].search).toString()).toBe('limit=50');
    expect(screen.getByText('apartment in Tirana')).toBeInTheDocument(); // no title
    expect(screen.getByText('"Morning please"')).toBeInTheDocument();
    expect(screen.getByText('Sold')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+355691' }).getAttribute('href')).toBe('tel:+355691');
    expect(screen.getByText('common:tomorrow')).toBeInTheDocument();
    expect(screen.getByText('property:viewings.relative.past')).toBeInTheDocument();
    expect(filterButton('common:all').textContent).toBe('common:all3');
  });

  it('asks again for one status when filtered', async () => {
    renderTab();
    await screen.findByText('Sea flat');
    fireEvent.click(filterButton('property:viewings.status.approved'));
    expect(await screen.findByText('apartment in Tirana')).toBeInTheDocument();
    expect(screen.queryByText('Sea flat')).toBeNull();
    expect(new URLSearchParams(lists().at(-1)!.search).get('status')).toBe('confirmed');
  });

  it('says so when there are none for a status', async () => {
    renderTab();
    await screen.findByText('Sea flat');
    fireEvent.click(filterButton('property:viewings.status.completed'));
    expect(await screen.findByText('property:viewings.empty.filtered')).toBeInTheDocument();
  });

  it('shows the reason it could not load, and tries again', async () => {
    failList = true;
    renderTab();
    expect(await screen.findByText('Viewings are resting')).toBeInTheDocument();
    failList = false;
    fireEvent.click(screen.getByRole('button', { name: 'common:tryAgain' }));
    expect(await screen.findByText('Sea flat')).toBeInTheDocument();
  });

  it('opens the property', async () => {
    renderTab();
    // The photo and the title both open it.
    const [photo, title] = await screen.findAllByRole('button', { name: 'Sea flat' });
    fireEvent.click(photo);
    fireEvent.click(title);
    expect(navigate).toHaveBeenCalledTimes(2);
    expect(navigate).toHaveBeenCalledWith(paths.property('p1'));
  });
});

describe('answering a request', () => {
  const patches = () => sent.filter(r => r.method === 'PATCH');

  it('approves a pending request and moves it in the counts', async () => {
    renderTab();
    await screen.findByText('Sea flat');
    fireEvent.click(within(card('Sea flat')).getByRole('button', { name: 'property:viewings.approve' }));
    await waitFor(() => expect(patches()).toHaveLength(1));
    expect(patches()[0]).toMatchObject({ path: '/viewings/v1/status', body: { status: 'confirmed' } });
    await waitFor(() => expect(within(card('Sea flat')).queryByRole('button', { name: 'property:viewings.approve' })).toBeNull());
    expect(filterButton('property:viewings.status.pending').textContent).toBe('property:viewings.status.pending');
    expect(filterButton('property:viewings.status.approved').textContent).toBe('property:viewings.status.approved2');
    expect(lists()).toHaveLength(1);
  });

  it('declines with a reason', async () => {
    renderTab();
    await screen.findByText('Sea flat');
    fireEvent.click(within(card('Sea flat')).getByRole('button', { name: 'property:viewings.decline' }));
    fireEvent.change(screen.getByPlaceholderText('property:viewings.declineReasonPlaceholder'), { target: { value: '  Booked  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'property:viewings.confirmDecline' }));
    await waitFor(() => expect(patches()).toHaveLength(1));
    expect(patches()[0]).toMatchObject({ path: '/viewings/v1/status', body: { status: 'cancelled', cancelReason: '  Booked  ' } });
    expect(await screen.findByText('Booked')).toBeInTheDocument();
    expect(filterButton('property:viewings.status.declined').textContent).toBe('property:viewings.status.declined2');
  });

  it('closes the decline form without sending', async () => {
    renderTab();
    await screen.findByText('Sea flat');
    fireEvent.click(within(card('Sea flat')).getByRole('button', { name: 'property:viewings.decline' }));
    fireEvent.click(screen.getByRole('button', { name: 'common:cancel' }));
    expect(screen.queryByPlaceholderText('property:viewings.declineReasonPlaceholder')).toBeNull();
    expect(patches()).toHaveLength(0);
  });

  it('marks a pending upcoming request completed', async () => {
    renderTab();
    await screen.findByText('Sea flat');
    fireEvent.click(within(card('Sea flat')).getByRole('button', { name: 'property:viewings.markCompleted' }));
    await waitFor(() => expect(patches()).toHaveLength(1));
    expect(patches()[0].body).toEqual({ status: 'completed' });
  });

  it('shows the server\'s reason when a change is refused', async () => {
    renderTab();
    await screen.findByText('apartment in Tirana');
    fireEvent.click(within(card('apartment in Tirana')).getByRole('button', { name: 'property:viewings.markCompleted' }));
    expect(await screen.findByText('Too late to change')).toBeInTheDocument();
    expect(within(card('apartment in Tirana')).getByRole('button', { name: 'property:viewings.cancelViewing' })).toBeInTheDocument();
  });
});
