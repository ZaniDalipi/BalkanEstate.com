/**
 * Characterization tests for the business directory page, written before the
 * P3-B5 split and kept unchanged after it: the list request and its filters
 * (tab, search, category, page), the tab URL, and the sign-in gates.
 * The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import BusinessDirectoryPage from '@/src/features/business-directory/BusinessDirectoryPage.page';

const h = vi.hoisted(() => ({
  navigate: vi.fn(),
  dispatch: vi.fn(),
  user: null as null | { id: string },
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate, goBack: vi.fn() }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: h.user }, dispatch: h.dispatch }) }));
vi.mock('@/components/shared/Footer', () => ({ default: () => null }));
vi.mock('@/src/features/promo', async (orig) => ({ ...(await orig<object>()), AdSlot: () => null }));

const card = (id: string, name: string, listingType = 'business') => ({
  id, name, slug: id, listingType, category: 'cleaning', services: [], contactPhone: '+38344123456',
  city: 'Prishtina', country: 'Kosovo', owner: {}, isActive: true,
});

let listRequests: URLSearchParams[] = [];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  listRequests = [];
  h.user = null;
  h.navigate.mockReset();
  h.dispatch.mockReset();
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    if (path === '/business-listings') {
      const params = url.searchParams;
      if (params.get('limit') === '20') listRequests.push(params);
      return json({ listings: [card('b1', 'Drita Cleaning'), card('b2', 'Arben Plumbing', 'individual')], total: 45, page: Number(params.get('page') ?? 1), totalPages: 3 });
    }
    if (path === '/business-listings/categories') return json({ categories: [], custom: [] });
    return json({ listings: [] });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const renderPage = (props: React.ComponentProps<typeof BusinessDirectoryPage> = {}) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><BusinessDirectoryPage {...props} /></MemoryRouter>
    </QueryClientProvider>,
  );

const last = () => listRequests[listRequests.length - 1];

describe('business directory page', () => {
  it('lists the first page of everything', async () => {
    renderPage();
    expect((await screen.findAllByText('Drita Cleaning')).length).toBeGreaterThan(0);
    expect(Object.fromEntries(last())).toEqual({ page: '1', limit: '20' });
  });

  it('asks for the tab the URL names', async () => {
    renderPage({ initialTab: 'individuals' });
    await waitFor(() => expect(last()?.get('listingType')).toBe('individual'));
  });

  it('changes the URL when a tab is picked', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /tabs\.businesses/ }));
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/business-directory\/businesses$/));
    await waitFor(() => expect(last().get('listingType')).toBe('business'));
  });

  it('searches from the first page', async () => {
    renderPage();
    await screen.findAllByText('Drita Cleaning');
    fireEvent.click(screen.getByRole('button', { name: /pagination\.next/ }));
    await waitFor(() => expect(last().get('page')).toBe('2'));
    const box = document.querySelector<HTMLInputElement>('form input[type="text"], form input[type="search"]')!;
    fireEvent.change(box, { target: { value: 'plumber' } });
    fireEvent.submit(box.closest('form')!);
    await waitFor(() => expect(last().get('search')).toBe('plumber'));
    expect(last().get('page')).toBe('1');
  });

  it('asks a visitor to sign in before listing a business', async () => {
    renderPage();
    await screen.findAllByText('Drita Cleaning');
    fireEvent.click(screen.getAllByRole('button', { name: /listYourBusiness|cta\.list|listBusiness/i })[0]);
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    expect(h.navigate).not.toHaveBeenCalled();
  });

  it('opens the create form for a signed-in user', async () => {
    h.user = { id: 'u1' };
    renderPage();
    await screen.findAllByText('Drita Cleaning');
    fireEvent.click(screen.getAllByRole('button', { name: /listYourBusiness|cta\.list|listBusiness/i })[0]);
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/business-directory\/new$/));
  });
});
