/** The business directory as a visitor uses it: the link holds the search, the server answers it. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string, options?: { count?: number }) => (options?.count === undefined ? key : `${key} ${options.count}`) }),
}));
const dispatch = vi.fn();
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: null }, dispatch }) }));
vi.mock('@/src/features/promo', () => ({ AdSlot: () => null }));
vi.mock('@/src/shared/components/seo', () => ({ SEO: () => null }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('../presentation/components/BusinessCard', () => ({ default: ({ listing }: { listing: { name: string } }) => <p>{listing.name}</p> }));
vi.mock('../presentation/components/BusinessDirectoryMap', () => ({ default: () => <p>the map</p> }));
vi.mock('../presentation/components/FeaturedProfessionalsRail', () => ({ default: () => null }));
vi.mock('../presentation/components/ListBusinessFab', () => ({ default: () => null }));
vi.mock('../presentation/components/BusinessDetailPage', () => ({ default: () => null }));
vi.mock('../presentation/components/CreateBusinessListingForm', () => ({ default: () => null }));
vi.mock('../presentation/hooks/useOffscreen', () => ({ useOffscreen: () => false }));
vi.mock('../presentation/components/CategoryFilterChips', () => ({
  default: ({ selected, onSelect }: { selected: string; onSelect: (c: string) => void }) => <button onClick={() => onSelect('custom:Solar')}>chip {selected}</button>,
}));
vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });

const { default: BusinessDirectoryPage } = await import('../presentation/pages/BusinessDirectoryPage');

let asked: URLSearchParams[] = [];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function answer(input: string) {
  const url = new URL(input, 'http://localhost');
  // The rail of professionals asks for its own few.
  if (!url.pathname.endsWith('/business-listings') || url.searchParams.get('limit') !== '20') return json({ listings: [], total: 0 });
  asked.push(url.searchParams);
  const page = Number(url.searchParams.get('page'));
  const total = url.searchParams.get('search') === 'nobody' ? 0 : 45;
  const listings = Array.from({ length: Math.max(0, Math.min(20, total - (page - 1) * 20)) }, (_, i) => ({ id: `b${(page - 1) * 20 + i}`, name: `Business ${(page - 1) * 20 + i}` }));
  return json({ listings, total, counts: { businesses: 31, individuals: 14, categories: 6 }, page, totalPages: Math.ceil(total / 20) });
}

beforeEach(() => {
  asked = [];
  dispatch.mockClear();
  vi.stubGlobal('fetch', vi.fn(async (input: string) => answer(input)));
});

function open(at: string) {
  window.history.replaceState(null, '', at);
  const router = createBrowserRouter([
    {
      element: <NuqsAdapter><Outlet /></NuqsAdapter>,
      children: [
        { path: '/business-directory', element: <BusinessDirectoryPage /> },
        { path: '/business-directory/individuals', element: <BusinessDirectoryPage initialTab="individuals" /> },
      ],
    },
  ]);
  render(<QueryClientProvider client={createTestQueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
}
const link = () => Object.fromEntries(new URLSearchParams(window.location.search));
const lastAsked = () => Object.fromEntries(asked.at(-1) ?? []);

describe('business directory', () => {
  it('asks the server for what the link says', async () => {
    open('/business-directory/individuals?q=tirana&category=cleaning&page=2');
    await screen.findByText('Business 20');
    expect(lastAsked()).toEqual({ search: 'tirana', category: 'cleaning', listingType: 'individual', page: '2', limit: '20' });
  });

  it('starts again at page one for a new category, in one step Back undoes', async () => {
    open('/business-directory?page=3');
    await screen.findByText('Business 40');
    fireEvent.click(screen.getByText(/^chip/));
    await waitFor(() => expect(link()).toEqual({ category: 'custom:Solar' }));
    await waitFor(() => expect(lastAsked()).toEqual({ customCategory: 'Solar', page: '1', limit: '20' }));
    act(() => window.history.back());
    await waitFor(() => expect(link()).toEqual({ page: '3' }));
    await screen.findByText('Business 40');
  });

  it('turns pages through the link', async () => {
    open('/business-directory');
    await screen.findByText('Business 0');
    fireEvent.click(screen.getByText('pagination.next'));
    await waitFor(() => expect(link()).toEqual({ page: '2' }));
    await screen.findByText('Business 20');
  });

  it('leads a link past the end to the last page', async () => {
    open('/business-directory?page=99');
    await screen.findByText('Business 44');
    expect(link()).toEqual({ page: '3' });
  });

  it('searches at once on the button, and keeps the map in the link', async () => {
    open('/business-directory');
    await screen.findByText('Business 0');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'solar' } });
    fireEvent.click(screen.getByText('search.button'));
    await waitFor(() => expect(link()).toEqual({ q: 'solar' }));
    await waitFor(() => expect(lastAsked().search).toBe('solar'));
    await screen.findByText('Business 0');
    fireEvent.click(screen.getByText('viewMode.map'));
    await screen.findByText('the map');
    expect(link()).toEqual({ q: 'solar', view: 'map' });
  });

  it('offers a way out of a search with no match', async () => {
    open('/business-directory?q=nobody');
    fireEvent.click(await screen.findByText('agents:filters.clearAllFilters'));
    await screen.findByText('Business 0');
    expect(link()).toEqual({});
  });
});
