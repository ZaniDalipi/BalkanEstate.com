/**
 * The home page's idle-time prefetch (B8f). It used to fill the section
 * caches with differently shaped data (all agents by rating, three agencies,
 * twelve raw news rows, unclamped testimonials); it now runs each section's
 * own query, so the cache holds exactly what the section would have fetched.
 */
import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const h = vi.hoisted(() => ({
  getTopAgents: vi.fn(),
  getTopAgencies: vi.fn(),
  getFeaturedCities: vi.fn(),
  fetchLatestNews: vi.fn(),
  apiRequest: vi.fn(),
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
vi.mock('@/src/infrastructure/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/infrastructure/api')>()),
  apiRequest: h.apiRequest,
}));
vi.mock('@/src/features/blog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/blog')>()),
  fetchLatestNews: h.fetchLatestNews,
}));

import { useHomePrefetch } from '../presentation/hooks/useHomePrefetch';

// The hook loads its queries lazily; load them once up front so the first
// test is not timed on transforming that module graph.
beforeAll(async () => {
  await import('../presentation/queries/homeQueries');
}, 30_000);

let client: QueryClient;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => {
  vi.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // Run the idle callback at once.
  vi.stubGlobal('requestIdleCallback', (cb: () => void) => { cb(); return 1; });
  vi.stubGlobal('cancelIdleCallback', vi.fn());
  // No Wikipedia covers in this test.
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
  h.getTopAgents.mockResolvedValue({
    agents: [
      { id: '1', name: 'Low', score: 10 },
      { id: '2', name: 'Top', score: 90 },
      { id: '3', name: '', score: 99 },
      { id: '4', name: 'Mid', score: 50 },
      { id: '5', name: 'Second', score: 70 },
    ],
  });
  h.getTopAgencies.mockResolvedValue({
    agencies: [
      { _id: 'a', name: 'Alpha', score: 40, totalProperties: 1 },
      { _id: 'b', name: 'Beta', score: 40, totalProperties: 9 },
      { _id: 'c', name: 'Gamma', score: 80 },
    ],
  });
  h.getFeaturedCities.mockResolvedValue([{ _id: 'tir', city: 'Tirana', country: 'Albania' }]);
  h.fetchLatestNews.mockResolvedValue({
    articles: [{ id: 'n1', title: 'T', excerpt: 'E', country: 'Kosovo', countryCode: 'XK', source: 'S', sourceUrl: 'u', coverImageUrl: 'c.jpg', category: 'tourism', publishedAt: '2026-03-04T10:00:00Z' }],
  });
  h.apiRequest.mockResolvedValue({ testimonials: [{ _id: 't1', name: 'Ana', rating: 9, quote: 'Q' }] });
});
// Unmount first: the hook's cleanup calls the stubbed cancelIdleCallback.
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useHomePrefetch', () => {
  it('runs each section\'s own request once the page is idle', async () => {
    renderHook(() => useHomePrefetch(), { wrapper });
    await waitFor(() => expect(client.getQueryData(['realEstateNews'])).toBeDefined());
    expect(h.getTopAgents).toHaveBeenCalledWith(10);
    expect(h.getTopAgencies).toHaveBeenCalledWith(10);
    expect(h.getFeaturedCities).toHaveBeenCalledWith(50);
    expect(h.fetchLatestNews).toHaveBeenCalledWith(50);
    expect(h.apiRequest).toHaveBeenCalledWith('/testimonials?limit=10', { requiresAuth: false });
  });

  it('fills the caches with the shapes the sections read', async () => {
    renderHook(() => useHomePrefetch(), { wrapper });
    await waitFor(() => expect(client.getQueryData(['realEstateNews'])).toBeDefined());
    await waitFor(() => expect(client.getQueryData(['testimonials'])).toBeDefined());
    expect(client.getQueryData<{ name: string }[]>(['topAgentsWeek'])!.map((a) => a.name)).toEqual(['Top', 'Second', 'Mid']);
    expect(client.getQueryData<{ name: string }[]>(['topAgenciesMonth'])!.map((a) => a.name)).toEqual(['Gamma', 'Beta', 'Alpha']);
    expect(client.getQueryData(['featuredCities'])).toEqual([{ _id: 'tir', city: 'Tirana', country: 'Albania' }]);
    expect(client.getQueryData(['realEstateNews'])).toEqual([
      expect.objectContaining({ id: 'n1', date: '2026-03-04', category: 'tourism', coverImageUrl: 'c.jpg' }),
    ]);
    expect(client.getQueryData(['testimonials'])).toEqual([expect.objectContaining({ id: 't1', rating: 5, profession: 'User' })]);
  });

  it('cancels the idle callback when the page leaves first', () => {
    vi.stubGlobal('requestIdleCallback', vi.fn(() => 7));
    const { unmount } = renderHook(() => useHomePrefetch(), { wrapper });
    unmount();
    expect(cancelIdleCallback).toHaveBeenCalledWith(7);
    expect(h.getTopAgents).not.toHaveBeenCalled();
  });
});
