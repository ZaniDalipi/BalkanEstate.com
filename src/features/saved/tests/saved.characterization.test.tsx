/**
 * Characterization tests for saved homes and saved searches, written before
 * the P3-B4 switch (AppContext copy → TanStack Query) and kept unchanged
 * after it. They run the real AppProvider and the app's query client; only
 * the sign-in check, the sign-out call and the socket are mocked, and the
 * network is stubbed at `fetch`, so they hold whichever store keeps the data.
 * The test i18n setup renders translation keys.
 */
import React, { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AppProvider, useAppContext } from '@/src/app/providers/AppContext';
import { queryClient } from '@/src/app/config/queryClient';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import SavedHomesPage from '@/src/features/saved/SavedHomesPage.page';
import SavedSearchesPage from '@/src/features/saved/SavedSearchesPage.page';
import { PropertyCard } from '@/src/features/property-details';
import { ConfirmationProvider } from '@/src/shared/hooks/useConfirmation';
import type { Property } from '@/src/shared/types/models';

vi.mock('@/src/features/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/auth')>()),
  checkAuth: vi.fn(async () => ({ id: 'u1', name: 'Ana', email: 'ana@example.com', role: 'buyer', isEmailVerified: true })),
  logout: vi.fn(async () => undefined),
}));
vi.mock('@/src/infrastructure/realtime/socketService', () => ({
  socketService: new Proxy({}, { get: () => vi.fn(() => () => undefined) }),
}));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/src/features/agencies', async (orig) => ({ ...(await orig<object>()), FeaturedAgencies: () => null }));

const backendHome = (id: string, title: string, city: string) => ({
  _id: id, title, price: 100000, city, country: 'Albania', address: 'Rr. 1', status: 'active',
  propertyType: 'apartment', beds: 2, baths: 1, sqft: 70, images: [], imageUrl: '', lat: 41.3, lng: 19.8, sellerId: 's1',
});
const backendSearch = (id: string, name: string) => ({
  _id: id, name, filters: { query: name }, drawnBoundsJSON: null,
  createdAt: '2026-01-01T00:00:00Z', lastAccessed: '2026-01-02T00:00:00Z', seenPropertyIds: [],
});

type Call = { method: string; path: string; body?: unknown };
let calls: Call[] = [];
let favorites: unknown[] = [];
let searches: unknown[] = [];
let failToggle = false;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  calls = [];
  favorites = [backendHome('h1', 'Tirana flat', 'Tirana'), backendHome('h2', 'Durres villa', 'Durres')];
  searches = [backendSearch('s1', 'Tirana under 150k')];
  failToggle = false;
  queryClient.clear();
  tokenService.setAccessToken('test-token');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '') + url.search;
    const method = init?.method ?? 'GET';
    calls.push({ method, path, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (path === '/favorites' && method === 'GET') return json({ favorites: favorites.map(p => ({ propertyId: p })) });
    if (path === '/saved-searches' && method === 'GET') return json({ savedSearches: searches });
    if (path === '/saved-searches' && method === 'POST') return json({ savedSearch: backendSearch('s-new', 'From server') });
    // Main's server-side matching: the per-search counts and one search's listings (harness: the new endpoints).
    if (path === '/saved-searches/counts') return json({ counts: [] });
    if (/^\/saved-searches\/[^/]+\/listings/.test(path)) return json({ properties: [], pagination: { total: 0 } });
    if (path === '/favorites/toggle') return failToggle ? json({ message: 'down' }, 500) : json({ success: true });
    if (path === '/conversations') return json({ conversations: [] });
    if (path === '/saved-agents') return json({ savedAgents: [] });
    if (path === '/agency-favorites') return json({ favorites: [] });
    return json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  tokenService.clearTokens();
});

/** Signs in on mount (as App does) and offers the context's sign-out and add-search. */
const Session: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const app = useAppContext();
  useEffect(() => { void app.checkAuthStatus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <button onClick={() => void app.logout()}>sign out</button>
      {children}
    </>
  );
};

const renderSignedIn = (ui: React.ReactNode) => render(
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AppProvider><ConfirmationProvider><Session>{ui}</Session></ConfirmationProvider></AppProvider>
      </MemoryRouter>
    </QueryClientProvider>
  </HelmetProvider>,
);

const sent = (method: string, path: string) => calls.filter(c => c.method === method && c.path === path);
const loadRequests = () => calls.filter(c => c.method === 'GET' && (c.path === '/favorites' || c.path === '/saved-searches'));

const otherHome = {
  id: 'h3', title: 'Vlora seaside', price: 90000, city: 'Vlora', country: 'Albania', address: 'Rr. 3',
  beds: 1, baths: 1, sqft: 50, images: [], imageUrl: '', lat: 40.4, lng: 19.5, propertyType: 'apartment', status: 'active',
  sellerId: 's2', seller: { type: 'private', name: 'S', phone: '' },
} as unknown as Property;

describe('saved homes', () => {
  it('loads the saved homes once at sign-in and lists them', async () => {
    renderSignedIn(<SavedHomesPage />);
    await screen.findByText('Tirana flat');
    expect(screen.getByText('Durres villa')).toBeTruthy();
    expect(loadRequests().map(c => c.path).sort()).toEqual(['/favorites', '/saved-searches']);
  });

  it('removes a home at once, then tells the server', async () => {
    renderSignedIn(<SavedHomesPage />);
    await screen.findByText('Tirana flat');
    // Homes are grouped by country and city in the order they were saved: Tirana first.
    fireEvent.click(screen.getAllByRole('button', { name: 'property:actions.removeFromFavorites' })[0]);
    await waitFor(() => expect(screen.queryByText('Tirana flat')).toBeNull());
    await waitFor(() => expect(sent('POST', '/favorites/toggle')).toHaveLength(1));
    expect(sent('POST', '/favorites/toggle')[0].body).toEqual({ propertyId: 'h1' });
    expect(screen.getByText('Durres villa')).toBeTruthy();
  });

  it('puts the home back when the server fails', async () => {
    failToggle = true;
    renderSignedIn(<SavedHomesPage />);
    await screen.findByText('Tirana flat');
    fireEvent.click(screen.getAllByRole('button', { name: 'property:actions.removeFromFavorites' })[0]);
    await waitFor(() => expect(sent('POST', '/favorites/toggle')).toHaveLength(1));
    await screen.findByText('Tirana flat');
  });

  it('adds a home hearted on a card anywhere else to the list', async () => {
    renderSignedIn(<><PropertyCard property={otherHome} /><SavedHomesPage /></>);
    await screen.findByText('Tirana flat');
    const heart = screen.getByRole('button', { name: 'property:actions.addToFavorites' });
    fireEvent.click(heart);
    await waitFor(() => expect(screen.getAllByText('Vlora seaside').length).toBeGreaterThan(1));
    expect(screen.getAllByRole('button', { name: 'property:actions.removeFromFavorites' }).length).toBe(3 + 1);
    await waitFor(() => expect(sent('POST', '/favorites/toggle')[0]?.body).toEqual({ propertyId: 'h3' }));
  });

  it('forgets the saved homes at sign-out', async () => {
    renderSignedIn(<SavedHomesPage />);
    await screen.findByText('Tirana flat');
    await act(async () => { fireEvent.click(screen.getByText('sign out')); });
    await waitFor(() => expect(screen.queryByText('Tirana flat')).toBeNull());
  });
});

describe('saved searches', () => {
  it('lists the searches loaded at sign-in', async () => {
    renderSignedIn(<SavedSearchesPage />);
    await screen.findByText('Tirana under 150k');
    expect(loadRequests()).toHaveLength(2);
  });

  it('marks a search seen when it is opened', async () => {
    renderSignedIn(<SavedSearchesPage />);
    fireEvent.click(await screen.findByText('Tirana under 150k'));
    await waitFor(() => expect(sent('PATCH', '/saved-searches/s1/access')).toHaveLength(1));
    expect(sent('PATCH', '/saved-searches/s1/access')[0].body).toEqual({ seenPropertyIds: [] });
  });

  // Main saves the example on the server (it was only added locally), so its matches can be counted there.
  it('offers an example search when there are none, and saves it on the server', async () => {
    searches = [];
    renderSignedIn(<SavedSearchesPage />);
    await waitFor(() => expect(loadRequests()).toHaveLength(2));
    const before = calls.length;
    fireEvent.click(await screen.findByRole('button', { name: /example/i }));
    // The empty state goes and the saved search is listed under the name the server gives it.
    await waitFor(() => expect(screen.queryByText('empty.title')).toBeNull());
    expect(screen.getAllByText('From server').length).toBeGreaterThan(0);
    const posted = calls.slice(before).filter(c => c.method === 'POST' && c.path === '/saved-searches');
    expect(posted).toHaveLength(1);
    expect(posted[0].body).toMatchObject({ name: 'example.name' });
  });

  it('forgets the searches at sign-out', async () => {
    renderSignedIn(<SavedSearchesPage />);
    await screen.findByText('Tirana under 150k');
    await act(async () => { fireEvent.click(screen.getByText('sign out')); });
    await waitFor(() => expect(screen.queryByText('Tirana under 150k')).toBeNull());
  });
});
