/** An agency's listings as a visitor uses them: the link holds the choice, the server answers it, twenty at a time. */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, options?: string | Record<string, unknown>) => {
      const name = key.split(/[.:]/).at(-1);
      return typeof options === 'object' ? `${name} ${Object.entries(options).filter(([k]) => k !== 'defaultValue').map(([, v]) => v).join('/')}` : name;
    },
  }),
}));
vi.mock('@/src/features/property-details/components/PropertyCard', () => ({ default: ({ property }: { property: { title: string } }) => <article>{property.title}</article> }));

const { default: AgencyListingsSection } = await import('../components/listings/AgencyListingsSection');

const COUNTS = { active: { sale: 25, rent: 20 }, sold: { sale: 2, rent: 0 }, rented: { sale: 0, rent: 0 } };
let asked: Record<string, string>[] = [];
let failing = false;

function answer(input: string) {
  const url = new URL(input, 'http://localhost');
  const query = Object.fromEntries(url.searchParams);
  asked.push(query);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  if (failing) return json({ message: 'down' }, 400);
  const none = query.query === 'nowhere';
  const counts = none ? { active: { sale: 0, rent: 0 }, sold: { sale: 0, rent: 0 }, rented: { sale: 0, rent: 0 } } : COUNTS;
  const { sale, rent } = counts[query.status as keyof typeof counts];
  const total = query.listingType ? counts[query.status as keyof typeof counts][query.listingType as 'sale' | 'rent'] : sale + rent;
  const page = Number(query.page);
  const size = Math.max(0, Math.min(20, total - (page - 1) * 20));
  const properties = Array.from({ length: size }, (_, i) => ({ id: `p${page}-${i}`, title: `${query.status} ${(page - 1) * 20 + i + 1}` }));
  return json({ properties, counts, pagination: { page, limit: 20, total, pages: Math.ceil(total / 20) } });
}

beforeEach(() => {
  asked = [];
  failing = false;
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async (input: string) => answer(input)));
});

function open(search = '') {
  window.history.replaceState(null, '', `/agencies/a${search}`);
  const section = <AgencyListingsSection agencyId="a1" figures={{ listingCounts: COUNTS, listingTypes: ['apartment', 'villa'] }} />;
  const router = createBrowserRouter([{ path: '/agencies/a', element: <NuqsAdapter>{section}</NuqsAdapter> }]);
  render(<QueryClientProvider client={createTestQueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
}
const link = () => Object.fromEntries(new URLSearchParams(window.location.search));
const cards = () => screen.queryAllByRole('article').map((card) => card.textContent);

describe('agency listings', () => {
  it('loads twenty, then the next twenty on Next', async () => {
    open();
    expect(screen.getByTestId('listings-loading').children).toHaveLength(20);
    await screen.findByText('active 1');
    expect(cards()).toHaveLength(20);
    expect(asked).toEqual([{ status: 'active', page: '1', limit: '20' }]);

    fireEvent.click(screen.getByRole('button', { name: 'nextPage' }));
    await screen.findByText('active 21');
    expect(screen.queryByText('active 1')).toBeNull();
    expect(link()).toEqual({ page: '2' });
    expect(screen.getByText('showingRange 21/40/45')).toBeInTheDocument();
  });

  it('opens the page the link names, and the last one when it names too many', async () => {
    open('?page=9');
    await screen.findByText('active 41');
    expect(link()).toEqual({ page: '3' });
  });

  it('starts a different list from its first page', async () => {
    open('?page=2');
    await screen.findByText('active 21');
    fireEvent.click(screen.getByRole('button', { name: /soldPropertiesTitle/ }));
    await screen.findByText('sold 1');
    expect(link()).toEqual({ status: 'sold' });
    expect(cards()).toHaveLength(2);
  });

  it('searches and filters on the server', async () => {
    open('?page=2');
    await screen.findByText('active 21');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'durres' } });
    fireEvent.submit(screen.getByRole('search'));
    fireEvent.change(screen.getByLabelText('propertyType'), { target: { value: 'villa' } });
    fireEvent.change(screen.getByLabelText('bedrooms'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('sortBy'), { target: { value: 'price_asc' } });
    fireEvent.change(screen.getByLabelText('maxPrice'), { target: { value: '90 000' } });
    fireEvent.blur(screen.getByLabelText('maxPrice'));
    await waitFor(() => expect(asked.at(-1)).toEqual({
      status: 'active', page: '1', limit: '20', query: 'durres', propertyType: 'villa', beds: '3', maxPrice: '90000', sortBy: 'price_asc',
    }));
  });

  it('offers only the types the agency has', async () => {
    open();
    await screen.findByText('active 1');
    expect([...screen.getByLabelText<HTMLSelectElement>('propertyType').options].map(({ value }) => value).sort()).toEqual(['', 'apartment', 'villa']);
  });

  it('says so when nothing matches, and resets', async () => {
    open('?q=nowhere');
    await screen.findByText('noMatches');
    fireEvent.click(screen.getByRole('button', { name: 'resetFilters' }));
    await screen.findByText('active 1');
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('points out a reversed price range', async () => {
    open('?minPrice=900&maxPrice=100');
    expect(await screen.findByRole('alert')).toHaveTextContent('errPrice');
  });

  it('offers another try when loading fails', async () => {
    failing = true;
    open();
    const retry = await screen.findByRole('button', { name: 'retry' }, { timeout: 5000 });
    failing = false;
    fireEvent.click(retry);
    await screen.findByText('active 1');
  });
});
