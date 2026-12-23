/**
 * Characterization of the home page's data sections as they behave before
 * the B8f refactor: what each asks the server for, how it ranks or picks what
 * it shows, its fallbacks, and where a click goes. Styling is not pinned.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { paths } from '@/src/app/router/paths';

const h = vi.hoisted(() => ({
  navigate: vi.fn(),
  getTopAgents: vi.fn(),
  getTopAgencies: vi.fn(),
  getFeaturedCities: vi.fn(),
  fetchLatestNews: vi.fn(),
  testimonials: vi.fn(),
}));

vi.mock('@/src/app/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/router/navigation')>()),
  navigate: h.navigate,
}));
vi.mock('@/src/features/agents/data/agentApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/agents/data/agentApi')>()),
  getTopAgents: h.getTopAgents,
}));
vi.mock('@/src/features/agencies/data/agencyApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/agencies/data/agencyApi')>()),
  getTopAgencies: h.getTopAgencies,
}));
vi.mock('@/src/features/cities/data/cityApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/cities/data/cityApi')>()),
  getFeaturedCities: h.getFeaturedCities,
}));
// Harness (B8f): the testimonials go through the API client now, so its
// answer for `/testimonials?limit=10` comes from `h.testimonials`, which
// replays what the old test's fetch stub returned.
vi.mock('@/src/infrastructure/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/infrastructure/api')>()),
  apiRequest: (path: string, options?: unknown) => h.testimonials(path, options),
}));
vi.mock('@/src/features/blog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/blog')>()),
  fetchLatestNews: h.fetchLatestNews,
}));

import TopAgentsSection from '../presentation/components/TopAgentsSection';
import TopAgenciesSection from '../presentation/components/TopAgenciesSection';
import PopularCitiesSection from '../presentation/components/PopularCitiesSection';
import { useTestimonials } from '../presentation/hooks/useTestimonials';
import { useRealEstateNews } from '../presentation/hooks/useRealEstateNews';

let client: QueryClient;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const renderIn = (ui: React.ReactElement) => render(ui, { wrapper });

const fetchMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
});
afterEach(() => vi.unstubAllGlobals());

const agent = (id: string, name: string, score: number) => ({ id, agentId: `a-${id}`, name, score, rating: 4.5 });
const agency = (id: string, name: string, score: number, totalProperties = 0) => ({ _id: id, id, slug: `${name.toLowerCase()}-${id}`, name, score, totalProperties });

describe('TopAgentsSection (characterization)', () => {
  it('asks for the 10-agent leaderboard and shows the best three by score', async () => {
    h.getTopAgents.mockResolvedValue({
      agents: [agent('1', 'Low', 10), agent('2', 'Top', 90), agent('3', '', 99), agent('4', 'Mid', 50), agent('5', 'Second', 70)],
    });
    renderIn(<TopAgentsSection />);
    await waitFor(() => expect(screen.getAllByText('Top').length).toBeGreaterThan(0));
    expect(h.getTopAgents).toHaveBeenCalledWith(10);
    // Desktop podium + phone stack: every podium agent is rendered twice.
    expect(screen.getAllByText('Top')).toHaveLength(2);
    expect(screen.getAllByText('Second')).toHaveLength(2);
    expect(screen.getAllByText('Mid')).toHaveLength(2);
    expect(screen.queryByText('Low')).toBeNull();
    // The nameless agent is dropped even with the best score.
    expect(client.getQueryData<{ name: string }[]>(['topAgentsWeek'])!.map((a) => a.name)).toEqual(['Top', 'Second', 'Mid']);
    // Desktop shows 2nd, 1st, 3rd from left to right.
    const desktop = screen.getAllByText(/^(Top|Second|Mid)$/).slice(0, 3).map((el) => el.textContent);
    expect(desktop).toEqual(['Second', 'Top', 'Mid']);
  });

  it('opens the agent\'s profile', async () => {
    h.getTopAgents.mockResolvedValue({ agents: [agent('1', 'Ana', 80)] });
    renderIn(<TopAgentsSection />);
    const card = (await screen.findByText('Ana')).closest('[role="button"]')!;
    fireEvent.click(card);
    expect(h.navigate).toHaveBeenCalledWith(paths.agent('a-1'), { direction: 'up' });
  });

  it('renders nothing when there are no agents', async () => {
    h.getTopAgents.mockResolvedValue({ agents: [] });
    const { container } = renderIn(<TopAgentsSection />);
    await waitFor(() => expect(h.getTopAgents).toHaveBeenCalled());
    await waitFor(() => expect(container.innerHTML).toBe(''));
  });
});

describe('TopAgenciesSection (characterization)', () => {
  it('asks for the 10-agency leaderboard, ranks by score then listings, shows three', async () => {
    h.getTopAgencies.mockResolvedValue({
      agencies: [agency('1', 'Alpha', 40, 5), agency('2', 'Beta', 40, 9), agency('3', 'Gamma', 80), agency('4', 'Delta', 10), agency('5', '', 99)],
    });
    renderIn(<TopAgenciesSection />);
    await waitFor(() => expect(screen.getAllByText('Gamma').length).toBeGreaterThan(0));
    expect(h.getTopAgencies).toHaveBeenCalledWith(10);
    expect(client.getQueryData<{ name: string }[]>(['topAgenciesMonth'])!.map((a) => a.name)).toEqual(['Gamma', 'Beta', 'Alpha']);
    expect(screen.queryByText('Delta')).toBeNull();
  });

  it('opens the agency page', async () => {
    const a = agency('7', 'Omega', 50);
    h.getTopAgencies.mockResolvedValue({ agencies: [a] });
    renderIn(<TopAgenciesSection />);
    const card = (await screen.findByText('Omega')).closest('[role="button"]') as HTMLElement;
    fireEvent.click(card);
    expect(h.navigate).toHaveBeenCalledWith(paths.agencyOf(a), { direction: 'up' });
  });
});

describe('PopularCitiesSection (characterization)', () => {
  const city = (id: string, name: string, country: string, imageUrl?: string) => ({
    _id: id, city: name, country, countryCode: 'XX', listingsCount: 12, marketTrend: 'rising', imageUrl,
  });

  it('asks for 50 featured cities and shows six, one per country, filling with seed cities', async () => {
    h.getFeaturedCities.mockResolvedValue([city('t', 'Tirana', 'Albania', 'x.jpg'), city('d', 'Durres', 'Albania', 'y.jpg')]);
    const onNavigate = vi.fn();
    renderIn(<PopularCitiesSection onNavigate={onNavigate} />);
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6));
    expect(h.getFeaturedCities).toHaveBeenCalledWith(50);
    expect(client.getQueryData(['featuredCities'])).toHaveLength(2);
    const countries = screen.getAllByRole('heading', { level: 3 }).map((el) => el.nextElementSibling!.textContent);
    expect(new Set(countries).size).toBe(6);
    expect(screen.getAllByText('Albania')).toHaveLength(1);
    // One of the two Albanian cities, chosen at random.
    const albanian = screen.getByText('Albania').previousElementSibling!.textContent!;
    expect(['Tirana', 'Durres']).toContain(albanian);
    fireEvent.click(screen.getByText('Albania').closest('button')!);
    expect(onNavigate).toHaveBeenCalledWith(`/explore-cities/${albanian}/Albania`);
    fireEvent.click(screen.getAllByText('home:cities.viewAll')[0]);
    expect(onNavigate).toHaveBeenLastCalledWith('/explore-cities');
  });

  it('looks a photo up on Wikipedia for a city without one, trying three titles', async () => {
    h.getFeaturedCities.mockResolvedValue([city('t', 'Tirana', 'Albania', 'x.jpg')]);
    // Only the "City, Country" title has a page.
    fetchMock.mockImplementation(async (url: string) => {
      const title = decodeURIComponent(url.split('/summary/')[1] ?? '');
      return title.includes(', ')
        ? { ok: true, json: async () => ({ thumbnail: { source: `https://img/${title.split(',')[0]}.jpg` } }) }
        : { ok: false, json: async () => ({}) };
    });
    renderIn(<PopularCitiesSection onNavigate={vi.fn()} />);
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6));
    const seed = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent!).find((n) => n !== 'Tirana')!;
    const country = screen.getByText(seed).nextElementSibling!.textContent!;
    await waitFor(() => expect(screen.getByAltText(seed).getAttribute('src')).toBe(`https://img/${seed}.jpg`));
    const opts = { headers: { Accept: 'application/json' } };
    expect(fetchMock).toHaveBeenCalledWith(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(seed)}`, opts);
    expect(fetchMock).toHaveBeenCalledWith(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(`${seed}, ${country}`)}`, opts);
    expect(fetchMock).not.toHaveBeenCalledWith(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(`${seed} (city)`)}`, opts);
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('Tirana'), expect.anything());
  });
});

describe('useTestimonials (characterization)', () => {
  it('reads 10 testimonials and maps them, clamping the rating to 1–5', async () => {
    h.testimonials.mockResolvedValue(({ testimonials: [
        { _id: 'a', name: 'Ana', rating: 7, quote: 'Great', source: 'platform', createdAt: '2026-01-01' },
        { _id: 'b', name: 'Ben', rating: 0, quote: 'Ok', source: 'google', createdAt: '2026-01-02', profession: 'Chef', country: 'Serbia' },
      ] }));
    const { result } = renderHook(() => useTestimonials(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(h.testimonials).toHaveBeenCalledWith('/testimonials?limit=10', { requiresAuth: false });
    expect(result.current.testimonials).toEqual([
      { id: 'a', name: 'Ana', avatarUrl: undefined, profession: 'User', country: '', rating: 5, quote: 'Great', source: 'platform', createdAt: '2026-01-01' },
      { id: 'b', name: 'Ben', avatarUrl: undefined, profession: 'Chef', country: 'Serbia', rating: 1, quote: 'Ok', source: 'google', createdAt: '2026-01-02' },
    ]);
    expect(client.getQueryData(['testimonials'])).toHaveLength(2);
  });

  it.each([
    ['a failed response', () => h.testimonials.mockRejectedValue(Object.assign(new Error('Server error'), { statusCode: 500 }))],
    ['an empty list', () => h.testimonials.mockResolvedValue({ testimonials: [] })],
    ['a network error', () => h.testimonials.mockRejectedValue(new Error('offline'))],
  ])('shows the six sample testimonials after %s', async (_label, arrange) => {
    arrange();
    const { result } = renderHook(() => useTestimonials(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.testimonials).toHaveLength(6);
    expect(result.current.testimonials[0]).toMatchObject({ id: 'demo-1', name: 'Elena Kovačević' });
    expect(result.current.error).toBeNull();
  });
});

describe('useRealEstateNews (characterization)', () => {
  const article = (id: string, country: string, extra: Record<string, unknown> = {}) => ({
    id, title: `T${id}`, excerpt: 'e', country, countryCode: 'XX', source: 's', sourceUrl: 'u',
    publishedAt: '2026-03-04T10:00:00.000Z', category: 'tourism', ...extra,
  });

  it('asks for 50 articles, maps them, and fills missing covers from Wikipedia per country', async () => {
    h.fetchLatestNews.mockResolvedValue({ articles: [
      article('1', 'Kosovo'),
      article('2', 'Kosovo', { category: undefined, coverImageUrl: 'https://cover.jpg' }),
    ] });
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ thumbnail: { source: 'https://thumb/pristina.jpg' } }) });
    const { result } = renderHook(() => useRealEstateNews(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(h.fetchLatestNews).toHaveBeenCalledWith(50);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('https://en.wikipedia.org/api/rest_v1/page/summary/Pristina');
    const byId = Object.fromEntries(result.current.allNews.map((n) => [n.id, n]));
    expect(byId['1']).toEqual({
      id: '1', title: 'T1', excerpt: 'e', country: 'Kosovo', countryCode: 'XX', source: 's', sourceUrl: 'u',
      date: '2026-03-04', category: 'tourism', imageGradient: 'bg-emerald-500', coverImageUrl: 'https://thumb/pristina.jpg',
    });
    expect(byId['2']).toMatchObject({ category: 'market', imageGradient: 'from-slate-500 to-gray-400', coverImageUrl: 'https://cover.jpg' });
    expect(result.current.countries[0]).toBe('All');
    expect(result.current.countries).toHaveLength(12);
  });

  it('filters by country and falls back to the sample news when the server has none', async () => {
    h.fetchLatestNews.mockResolvedValue({ articles: [] });
    const { result } = renderHook(() => useRealEstateNews(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.allNews).toHaveLength(33);
    expect(result.current.news).toHaveLength(33);
    act(() => result.current.setSelectedCountry('Albania'));
    expect(result.current.news.map((n) => n.id).sort()).toEqual(['f1', 'f1b', 'f1c']);
  });

  it('falls back to the sample news when the request fails', async () => {
    h.fetchLatestNews.mockRejectedValue(new Error('down'));
    const { result } = renderHook(() => useRealEstateNews(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.allNews).toHaveLength(33);
  });
});
