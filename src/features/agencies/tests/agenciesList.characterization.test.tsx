/**
 * Characterization tests for the agencies list, written before the P3-B5 move
 * and kept unchanged after it: the list request and its filters, the order,
 * the "my agency" request, and the gates on creating an agency.
 * The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import AgenciesListPage from '@/src/features/agencies/AgenciesListPage.page';

type TestUser = { id: string; role: string; agencyId?: string };

const h = vi.hoisted(() => ({
  user: null as null | TestUser,
  dispatch: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock('@/context/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user }, dispatch: h.dispatch }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate, goBack: vi.fn() }));
vi.mock('@/src/components/seo', async (orig) => ({ ...(await orig<object>()), SEO: () => null }));
vi.mock('@/components/shared/Footer', () => ({ default: () => null }));

const agency = (id: string, name: string, totalProperties: number) => ({
  _id: id, id, name, slug: id, city: 'Tirana', country: 'Albania', totalProperties, totalAgents: 2, yearsInBusiness: 3,
});

let sent: { method: string; path: string; query: URLSearchParams }[] = [];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  h.user = null;
  h.dispatch.mockReset();
  h.navigate.mockReset();
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    sent.push({ method: (init?.method ?? 'GET').toUpperCase(), path, query: url.searchParams });
    if (path === '/agencies') return json({ agencies: [agency('a1', 'Alba Small', 2), agency('a2', 'Besa Big', 40)] });
    if (path === '/agencies/mine1') return json({ agency: agency('mine1', 'My Own Agency', 5) });
    return json({});
  }));
});
afterEach(() => vi.unstubAllGlobals());

const renderAs = async (user: TestUser | null) => {
  h.user = user;
  // The page reads through TanStack Query since the P3-B5 split (the app provides the client).
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><AgenciesListPage /></MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findAllByText('Besa Big');
};
const lists = () => sent.filter(r => r.path === '/agencies');

describe('agencies list', () => {
  it('asks for 50 agencies and shows the one with most properties first', async () => {
    await renderAs(null);
    expect(Object.fromEntries(lists()[0].query)).toEqual({ limit: '50' });
    const names = screen.getAllByText(/^(Alba Small|Besa Big)$/).map(n => n.textContent);
    expect(names[0]).toBe('Besa Big');
  });

  it('the featured filter asks for featured agencies', async () => {
    await renderAs(null);
    fireEvent.click(screen.getByText('agencies.filterFeatured'));
    await waitFor(() => expect(lists().some(r => r.query.get('featured') === 'true')).toBe(true));
  });

  it('a search is sent with the list request', async () => {
    await renderAs(null);
    const input = screen.getAllByRole('textbox')[0];
    fireEvent.change(input, { target: { value: 'tirana' } });
    await waitFor(() => expect(lists().some(r => r.query.get('search') === 'tirana')).toBe(true));
  });

  it('"my agency" loads the user\'s own agency', async () => {
    await renderAs({ id: 'u1', role: 'agent', agencyId: 'mine1' });
    fireEvent.click(screen.getByText('agencies.filterMyAgency'));
    expect(await screen.findAllByText('My Own Agency')).not.toHaveLength(0);
    expect(sent.some(r => r.method === 'GET' && r.path === '/agencies/mine1')).toBe(true);
  });

  it('opening an agency hands it to the page', async () => {
    await renderAs(null);
    fireEvent.click(screen.getAllByText('Besa Big')[0]);
    await waitFor(() => expect(h.navigate).toHaveBeenCalled());
    expect(h.navigate.mock.calls[0][1]).toEqual({ state: { agency: expect.objectContaining({ id: 'a2' }) } });
  });
});

describe('creating an agency', () => {
  const create = () => fireEvent.click(screen.getByText('agencies.createAgencyToday'));

  it('a visitor is asked to sign in', async () => {
    await renderAs(null);
    create();
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
  });

  it('a buyer is sent to become an agent first', async () => {
    await renderAs({ id: 'b1', role: 'buyer' });
    create();
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/\/account\/profile$/));
  });

  it('an agent with an agency is shown it', async () => {
    await renderAs({ id: 'u1', role: 'agent', agencyId: 'mine1' });
    create();
    await waitFor(() => expect(sent.some(r => r.path === '/agencies/mine1')).toBe(true));
    expect(h.dispatch).not.toHaveBeenCalledWith({ type: 'TOGGLE_ENTERPRISE_MODAL', payload: true });
  });

  it('an agent without one gets the creation dialog', async () => {
    await renderAs({ id: 'u2', role: 'agent' });
    create();
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_ENTERPRISE_MODAL', payload: true });
  });
});
