/** The agencies page as a visitor uses it: the link holds the search, the server answers it. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string, options?: { count?: number }) => (options?.count === undefined ? key : `${key} ${options.count}`) }),
}));
let currentUser: { role: string; agencyId?: string } | null = null;
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser }, dispatch: vi.fn() }) }));
vi.mock('@/src/components/seo', () => ({ SEO: () => null }));
vi.mock('@/components/shared/Footer', () => ({ default: () => null }));
vi.mock('../components/directory/AgencyCard', () => ({ default: ({ agency, index }: { agency: { name: string }; index: number }) => <p>{`#${index + 1} ${agency.name}`}</p> }));
vi.mock('../components/AgencyScoringPanel', () => ({ default: () => null }));

const { default: AgenciesListPage } = await import('../components/AgenciesListPage');

const TOTAL = 25;
const SUMMARY = { totalAgents: 90, totalProperties: 800, mostProperties: 70, mostAgents: 9, mostExperience: 30 };
let asked: URLSearchParams[] = [];
let failing = false;
let failingPlaces = false;
const PLACES = [
  { code: 'AL', count: 5, cities: [{ name: 'Durrës', count: 1 }, { name: 'Tirana', count: 4 }] },
  { code: 'RS', count: 2, cities: [{ name: 'Belgrade', count: 2 }] },
];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function answer(input: string) {
  const url = new URL(input, 'http://localhost');
  const path = url.pathname.replace(/^.*\/api/, '');
  if (path === '/agencies/mine1') return json({ agency: { _id: 'mine1', name: 'My agency', totalAgents: 2 } });
  if (path === '/agencies/places') return failingPlaces ? json({ message: 'down' }, 500) : json({ countries: PLACES });
  if (path !== '/agencies') return json({});
  asked.push(url.searchParams);
  if (failing) return json({ message: 'down' }, 500);
  const total = url.searchParams.get('search') === 'nobody' ? 0 : TOTAL;
  const page = Number(url.searchParams.get('page'));
  const limit = Number(url.searchParams.get('limit'));
  const agencies = Array.from({ length: Math.max(0, Math.min(limit, total - (page - 1) * limit)) }, (_, i) => {
    const n = (page - 1) * limit + i + 1;
    return { _id: `id${n}`, name: `Agency ${n}` };
  });
  return json({ agencies, summary: SUMMARY, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

beforeEach(() => {
  asked = [];
  failing = false;
  failingPlaces = false;
  currentUser = null;
  vi.stubGlobal('fetch', vi.fn(async (input: string) => answer(input)));
});

function open(at = '/agencies') {
  window.history.replaceState(null, '', at);
  const router = createBrowserRouter([{ path: '/agencies', element: <NuqsAdapter><AgenciesListPage /></NuqsAdapter> }]);
  render(<QueryClientProvider client={createTestQueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
}
const link = () => Object.fromEntries(new URLSearchParams(window.location.search));
const lastAsked = () => Object.fromEntries(asked.at(-1) ?? []);

describe('agencies page', () => {
  it('asks the server for what the link says', async () => {
    open('/agencies?q=split&show=featured&sort=years');
    await screen.findByText('#1 Agency 1');
    expect(lastAsked()).toEqual({ search: 'split', featured: 'true', sort: 'years', page: '1', limit: '21' });
    expect(screen.getByText('800')).toBeInTheDocument();
  });

  it('ignores values the page does not offer', async () => {
    open('/agencies?show=secret&sort=password');
    await screen.findByText('#1 Agency 1');
    expect(lastAsked()).toEqual({ sort: 'properties', page: '1', limit: '21' });
  });

  it('puts the order and the filter in the link, and Back takes them out one by one', async () => {
    open();
    await screen.findByText('#1 Agency 1');
    fireEvent.change(screen.getByRole('combobox', { name: 'filters.sortBy' }), { target: { value: 'name' } });
    await waitFor(() => expect(link()).toEqual({ sort: 'name' }));
    expect(screen.getByTestId('agency-cards-skeleton')).toBeInTheDocument();
    fireEvent.click(screen.getByText('agencies.filterFeatured'));
    await waitFor(() => expect(link()).toEqual({ sort: 'name', show: 'featured' }));
    await waitFor(() => expect(lastAsked()).toMatchObject({ sort: 'name', featured: 'true' }));
    act(() => window.history.back());
    await waitFor(() => expect(link()).toEqual({ sort: 'name' }));
  });

  it('searches after a pause in typing, once', async () => {
    open();
    await screen.findByText('#1 Agency 1');
    for (const text of ['z', 'za', 'zag']) fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
    await waitFor(() => expect(link()).toEqual({ q: 'zag' }));
    await waitFor(() => expect(lastAsked().search).toBe('zag'));
    expect(asked.filter((params) => params.has('search'))).toHaveLength(1);
  });

  it('keeps ranking as further pages load', async () => {
    open();
    await screen.findByText('#21 Agency 21');
    fireEvent.click(screen.getByText(/agencies\.showMore 4/));
    await screen.findByText('#25 Agency 25');
    expect(screen.queryByText(/agencies\.showMore/)).not.toBeInTheDocument();
  });

  it("shows one's own agency from its link", async () => {
    currentUser = { role: 'agent', agencyId: 'mine1' };
    open('/agencies?show=mine');
    await screen.findByText('#1 My agency');
    expect(asked).toHaveLength(0);
  });

  it('lists everyone for "my agency" without an agency', async () => {
    open('/agencies?show=mine');
    await screen.findByText('#1 Agency 1');
  });

  it('narrows to a country, then a city, and back to everywhere', async () => {
    open();
    fireEvent.change(await screen.findByLabelText('common:placeFilter.country'), { target: { value: 'AL' } });
    await waitFor(() => expect(link()).toEqual({ country: 'AL' }));
    const city = screen.getByLabelText('common:placeFilter.city');
    expect(within(city).getAllByRole('option').map((option) => option.textContent)).toEqual(['common:placeFilter.allCities', 'Durrës (1)', 'Tirana (4)']);
    fireEvent.change(city, { target: { value: 'AL|Tirana' } });
    await waitFor(() => expect(lastAsked()).toMatchObject({ country: 'AL', city: 'Tirana' }));
    fireEvent.click(screen.getByText('common:placeFilter.clear'));
    await waitFor(() => expect(link()).toEqual({}));
  });

  it('takes a city before its country, and a country by name from a link', async () => {
    open('/agencies?country=Albania');
    expect(await screen.findByLabelText('common:placeFilter.country')).toHaveValue('AL');
    expect(lastAsked().country).toBe('Albania');
    fireEvent.change(screen.getByLabelText('common:placeFilter.country'), { target: { value: '' } });
    await waitFor(() => expect(link()).toEqual({}));
    fireEvent.change(screen.getByLabelText('common:placeFilter.city'), { target: { value: 'RS|Belgrade' } });
    await waitFor(() => expect(link()).toEqual({ country: 'RS', city: 'Belgrade' }));
  });

  it('leads out of a search nobody matches, and out of a failed list of places', async () => {
    failingPlaces = true;
    open('/agencies?q=nobody&country=AL');
    expect(await screen.findByRole('alert')).toHaveTextContent('common:placeFilter.failed');
    failingPlaces = false;
    fireEvent.click(screen.getByText('common:placeFilter.retry'));
    expect(await screen.findByLabelText('common:placeFilter.country')).toHaveValue('AL');
    fireEvent.click(await screen.findByText('filters.clearAllFilters'));
    await screen.findByText('#1 Agency 1');
    expect(link()).toEqual({});
  });

  it('says when nothing matches, and when the list could not be loaded', async () => {
    open('/agencies?q=nobody');
    await screen.findByText('agencies.noAgenciesFound');
    failing = true;
    fireEvent.click(screen.getByText('agencies.filterFeatured'));
    expect(await screen.findByRole('alert')).toHaveTextContent('agencies.unableToLoad');
    failing = false;
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    await screen.findByText('#1 Agency 1');
  });
});
