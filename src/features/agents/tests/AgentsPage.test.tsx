/** The agents page as a visitor uses it: the link holds the search, the server answers it. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string, options?: { count?: number }) => (options?.count === undefined ? key : `${key} ${options.count}`) }),
}));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: null }, dispatch: vi.fn() }) }));
vi.mock('@/src/features/promo', () => ({ AdSlot: () => null }));
vi.mock('@/src/components/seo', () => ({ SEO: () => null }));
vi.mock('@/components/shared/Footer', () => ({ default: () => null }));
vi.mock('../components/AgentCard', () => ({ default: ({ agent }: { agent: { name: string } }) => <p>{agent.name}</p> }));
vi.mock('../components/AgentScoringPanel', () => ({ default: () => null }));
vi.mock('../components/AgentProfilePage', () => ({ default: ({ agent }: { agent: { name: string } }) => <h1>Profile of {agent.name}</h1> }));

const { default: AgentsPage } = await import('../components/AgentsPage');

const TOTAL = 20;
let asked: URLSearchParams[] = [];
let failing = false;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const agent = (n: number) => ({ _id: `id${n}`, agentId: `AGT-${n}`, userId: { _id: `u${n}`, name: `Agent ${n}` } });

function answer(input: string) {
  const url = new URL(input, 'http://localhost');
  const path = url.pathname.replace(/^.*\/api/, '');
  if (path === '/agents/totals') return json({ agents: TOTAL, activeListings: 77 });
  if (path === '/agents/places') return json({ countries: [{ code: 'AL', count: 5, cities: [{ name: 'Tirana', count: 4 }] }] });
  if (path === '/agencies') return json({ agencies: [], pagination: { total: 5 } });
  if (path.startsWith('/agents/')) return path.endsWith('AGT-3') ? json({ agent: agent(3) }) : json({ message: 'Agent not found' }, 404);
  if (path !== '/agents') return json({});
  asked.push(url.searchParams);
  if (failing) return json({ message: 'down' }, 500);
  const total = url.searchParams.get('search') === 'nobody' ? 0 : TOTAL;
  const page = Number(url.searchParams.get('page'));
  const limit = Number(url.searchParams.get('limit'));
  const agents = Array.from({ length: Math.max(0, Math.min(limit, total - (page - 1) * limit)) }, (_, i) => agent((page - 1) * limit + i));
  const near = url.searchParams.has('city') ? { near: { radiusKm: 5 } } : {};
  return json({ agents, pagination: { page, limit, total, pages: Math.ceil(total / limit) }, ...near });
}

beforeEach(() => {
  asked = [];
  failing = false;
  vi.stubGlobal('fetch', vi.fn(async (input: string) => answer(input)));
});

function open(at = '/agents') {
  const page = <NuqsAdapter><AgentsPage /></NuqsAdapter>;
  window.history.replaceState(null, '', at);
  const router = createBrowserRouter([{ path: '/agents', element: page }, { path: '/agents/:agentId', element: page }]);
  render(<QueryClientProvider client={createTestQueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
  return router;
}
const link = () => Object.fromEntries(new URLSearchParams(window.location.search));
const lastAsked = () => Object.fromEntries(asked.at(-1) ?? []);

describe('agents page', () => {
  it('asks the server for what the link says', async () => {
    open('/agents?q=split&in=location&specialization=Luxury,Commercial&minRating=4.5&minExperience=10&price=mid&licensed=true&sort=name');
    await screen.findByText('Agent 0');
    expect(lastAsked()).toEqual({
      search: 'split', in: 'location', specialization: 'Luxury,Commercial', minRating: '4.5', minExperience: '10', price: 'mid',
      licensed: 'true', sort: 'name', page: '1', limit: '9',
    });
  });

  it('ignores values the page does not offer', async () => {
    open('/agents?minRating=9&price=free&sort=password&specialization=Nope');
    await screen.findByText('Agent 0');
    expect(lastAsked()).toEqual({ sort: 'rating', page: '1', limit: '9' });
  });

  it('puts a filter in the link, and Back takes it out', async () => {
    open();
    await screen.findByText('Agent 0');
    fireEvent.click(screen.getByText('agents:filters.showFilters'));
    fireEvent.click(screen.getByText('agents:filters.types.luxury'));
    await waitFor(() => expect(link()).toEqual({ specialization: 'Luxury' }));
    expect(screen.getByTestId('agent-cards-skeleton')).toBeInTheDocument();
    await waitFor(() => expect(lastAsked().specialization).toBe('Luxury'));
    await screen.findByText('Agent 0');
    act(() => window.history.back());
    await waitFor(() => expect(link()).toEqual({}));
  });

  it('searches after a pause in typing, once', async () => {
    open();
    await screen.findByText('Agent 0');
    const box = screen.getByRole('textbox', { name: 'search.placeholders.all' });
    for (const text of ['a', 'an', 'ana']) fireEvent.change(box, { target: { value: text } });
    expect(box).toHaveValue('ana');
    await waitFor(() => expect(link()).toEqual({ q: 'ana' }));
    await waitFor(() => expect(lastAsked().search).toBe('ana'));
    expect(asked.filter((params) => params.has('search'))).toHaveLength(1);
  });

  it('loads further pages until everyone is listed', async () => {
    open();
    await screen.findByText('Agent 8');
    fireEvent.click(screen.getByText('results.showMore', { exact: false }));
    await screen.findByText('Agent 17');
    fireEvent.click(screen.getByText('results.showMore', { exact: false }));
    await screen.findByText('Agent 19');
    expect(screen.queryByText('results.showMore', { exact: false })).not.toBeInTheDocument();
  });

  it('offers a way out of a search with no match', async () => {
    open('/agents?q=nobody&licensed=true');
    await screen.findByText('agents:results.noAgentsFound');
    fireEvent.click(screen.getByText('agents:filters.clearAllFilters'));
    await screen.findByText('Agent 0');
    expect(link()).toEqual({});
  });

  it('narrows to a city, and back with the other filters', async () => {
    open('/agents?q=nobody');
    fireEvent.change(await screen.findByLabelText('common:placeFilter.city'), { target: { value: 'AL|Tirana' } });
    await waitFor(() => expect(link()).toEqual({ q: 'nobody', inCountry: 'AL', inCity: 'Tirana' }));
    await waitFor(() => expect(lastAsked()).toEqual({ search: 'nobody', inCountry: 'AL', inCity: 'Tirana', sort: 'rating', page: '1', limit: '9' }));
    fireEvent.click(await screen.findByText('agents:filters.clearAllFilters'));
    await waitFor(() => expect(link()).toEqual({}));
  });

  it('lists the agents near a place, and leads back to all of them', async () => {
    open('/agents?near=42.00,21.43&city=Skopje&area=Centar&country=MK&sort=nearest');
    expect(screen.getByTestId('near-count-skeleton')).toBeInTheDocument();
    await screen.findByText('Agent 0');
    expect(lastAsked()).toEqual({ near: '42.00,21.43', city: 'Skopje', area: 'Centar', country: 'MK', sort: 'nearest', page: '1', limit: '9' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('near.title');
    expect(screen.getByText('near.found')).toBeInTheDocument();
    expect(screen.queryByLabelText('common:placeFilter.country')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('near.showAll'));
    await waitFor(() => expect(link()).toEqual({}));
    await waitFor(() => expect(lastAsked()).toEqual({ sort: 'rating', page: '1', limit: '9' }));
  });

  it('offers all agents when none are near the place', async () => {
    open('/agents?city=Skopje&q=nobody');
    await screen.findByText('agents:near.none');
    fireEvent.click(screen.getByText('agents:near.showAll'));
    await screen.findByText('Agent 0');
    expect(link()).toEqual({});
  });

  it('says when the list could not be loaded, and tries again', async () => {
    failing = true;
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('common:errors.genericError');
    failing = false;
    fireEvent.click(screen.getByText('agents:agencies.tryAgain'));
    await screen.findByText('Agent 0');
  });

  it('opens a profile by its link, and the directory for an unknown one', async () => {
    const router = open('/agents/AGT-3');
    await screen.findByText('Profile of Agent 3');
    await act(() => router.navigate('/agents/AGT-404'));
    await screen.findByText('Agent 0');
  });
});
