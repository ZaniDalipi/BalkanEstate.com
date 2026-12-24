/**
 * Characterization tests for the valuation page, written before the P3-B3 move
 * and kept unchanged after it: the form → POST /valuations → report flow, the
 * device-local history, and the signed-in history request. Public entry only.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import ValuationPage from '@/src/features/valuation/ValuationPage.page';
import { API_URL } from '@/src/infrastructure/api/config';
import { tokenService } from '@/src/infrastructure/api/tokenService';

const app = vi.hoisted(() => ({ isAuthenticated: false }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: app.isAuthenticated }, dispatch: vi.fn() }),
}));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/src/infrastructure/geo/osmService', () => ({
  searchLocation: vi.fn(async () => [{
    place_id: 1, lat: '41.3275', lon: '19.8187', display_name: 'Rruga Myslym Shyri, Tirana, 1001, Albania',
    address: { road: 'Rruga Myslym Shyri', city: 'Tirana', country: 'Albania' },
  }]),
}));

type Call = { url: string; method: string; body?: unknown };
let calls: Call[] = [];
const store = new Map<string, string>();

const valuationReply = {
  _id: 'v1', address: 'Rruga Myslym Shyri, Tirana, Albania', city: 'Tirana', country: 'Albania',
  propertyType: 'apartment', sqft: 80, beds: 3, baths: 1, estimatedValue: 152000,
  valueLow: 140000, valueHigh: 165000, pricePerSqm: 1900, confidenceScore: 78,
  breakdown: { baseValue: 140000, locationAdjustment: 8000, conditionAdjustment: 2000, amenitiesAdjustment: 1500, marketTrendAdjustment: 500, sizeAdjustment: 0, ageAdjustment: 0 },
  comparables: [{ address: 'Rruga Ibrahim Rugova', city: 'Tirana', price: 149000, sqft: 78, pricePerSqm: 1910, beds: 2, baths: 1, propertyType: 'apartment' }],
  marketTrend: 'stable', avgDaysOnMarket: 41, demandScore: 72, aiInsights: 'Central location, steady demand.',
  dataSource: 'calculated', createdAt: '2026-11-01T10:00:00.000Z', expiresAt: '2026-12-01T10:00:00.000Z',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  calls = [];
  store.clear();
  app.isAuthenticated = false;
  vi.mocked(window.localStorage.getItem).mockImplementation((k: string) => store.get(k) ?? null);
  vi.mocked(window.localStorage.setItem).mockImplementation((k: string, v: string) => { store.set(k, v); });
  vi.mocked(window.localStorage.removeItem).mockImplementation((k: string) => { store.delete(k); });
  vi.mocked(global.fetch).mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const path = url.replace(API_URL, '').split('?')[0];
    if (method === 'POST' && path === '/valuations') return json(200, { success: true, data: valuationReply });
    if (path === '/valuations/user/history') return json(200, { success: true, count: 1, data: [{ ...valuationReply, _id: 'server-1', city: 'Durres' }] });
    return json(200, { csrfToken: 't' });
  });
});
afterEach(() => {
  vi.mocked(window.localStorage.getItem).mockReset();
  vi.mocked(window.localStorage.setItem).mockReset();
  vi.mocked(window.localStorage.removeItem).mockReset();
  tokenService.clearTokens();
});

const renderPage = () => render(
  <HelmetProvider>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><ValuationPage /></MemoryRouter>
    </QueryClientProvider>
  </HelmetProvider>,
);

const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

// Since the Valuation V2 merge the page asks /valuations/v2/config first and shows
// the V1 form only once no market runs V2 (the stub answers with no markets).
const renderV1Page = async () => {
  const result = renderPage();
  await waitFor(() => expect(document.querySelector('form input[type="text"]')).not.toBeNull());
  return result;
};

describe('valuation page', () => {
  it('keeps the submit disabled until a place is picked', async () => {
    await renderV1Page();
    const submit = document.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submit).toBeDisabled();
  });

  it('sends the form to POST /valuations, shows the report and saves it on the device', async () => {
    const { container } = await renderV1Page();
    const search = document.querySelector('form input[type="text"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'Myslym Shyri' } });
    const option = await screen.findByText(/Myslym Shyri/, { selector: 'button *, button' }, { timeout: 2000 });
    fireEvent.click(option.closest('button') ?? option);
    const moreBeds = screen.getAllByRole('button').find(b => /\+$/.test(b.getAttribute('aria-label') ?? ''))!;
    fireEvent.click(moreBeds);
    const submit = document.querySelector('button[type="submit"]') as HTMLButtonElement;
    await waitFor(() => expect(submit).not.toBeDisabled());
    fireEvent.click(submit);

    await waitFor(() => expect(calls.some(c => c.method === 'POST' && c.url.endsWith('/valuations'))).toBe(true));
    const post = calls.find(c => c.method === 'POST' && c.url.endsWith('/valuations'))!;
    expect(post.body).toMatchSnapshot('request body');
    await waitFor(() => expect(textOf(container)).toContain('152'));
    expect(textOf(container)).toMatchSnapshot('report');
    fireEvent.click(screen.getAllByRole('button').find(b => /result\.valueBreakdown/.test(b.textContent ?? ''))!);
    fireEvent.click(screen.getAllByRole('button').find(b => /result\.comparableProperties/.test(b.textContent ?? ''))!);
    await waitFor(() => expect(textOf(container)).toContain('Rruga Ibrahim Rugova'));
    expect(textOf(container)).toMatchSnapshot('report with breakdown and comparables');
    const saved = JSON.parse(store.get('be:valuation-history:v1') ?? '[]');
    expect(saved).toHaveLength(1);
    expect(saved[0]._id).toBe('v1');
  });

  it('sends every detail and advanced option the visitor set', async () => {
    await renderV1Page();
    const search = document.querySelector('form input[type="text"]') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'Myslym Shyri' } });
    const option = await screen.findByText(/Myslym Shyri/, { selector: 'button *, button' }, { timeout: 2000 });
    fireEvent.click(option.closest('button') ?? option);
    const byText = (re: RegExp) => screen.getAllByRole('button').find(b => re.test(b.textContent ?? ''))!;
    fireEvent.click(byText(/propertyTypes\.villa/));
    fireEvent.click(byText(/propertyTypes\.apartment/));
    const size = document.querySelector('input[inputmode="numeric"]') as HTMLInputElement;
    fireEvent.change(size, { target: { value: '95a' } });
    const counters = screen.getAllByRole('button').filter(b => /[+−]$/.test(b.getAttribute('aria-label') ?? ''));
    fireEvent.click(counters[3]); // baths +
    fireEvent.click(counters[8]); // toilets − (stays 0)
    fireEvent.click(counters[13]); // storage rooms +
    fireEvent.click(byText(/conditions\.excellent/));
    fireEvent.click(byText(/form\.showAdvanced/));
    const numbers = [...document.querySelectorAll('input[type="number"]')] as HTMLInputElement[];
    fireEvent.change(numbers[0], { target: { value: '2012' } });
    fireEvent.change(numbers[1], { target: { value: '4' } });
    fireEvent.change(numbers[2], { target: { value: '9' } });
    fireEvent.click(byText(/views\.sea/));
    fireEvent.click(byText(/views\.city/));
    fireEvent.click(byText(/views\.sea/));
    fireEvent.click(byText(/furnishing\.semiFurnished/));
    fireEvent.click(byText(/amenities\.balcony/));
    fireEvent.click(byText(/amenities\.parking/));
    expect(document.body.textContent).toMatch(/roomsTotal/);
    fireEvent.click(document.querySelector('button[type="submit"]') as HTMLButtonElement);
    await waitFor(() => expect(calls.some(c => c.method === 'POST' && c.url.endsWith('/valuations'))).toBe(true));
    expect(calls.find(c => c.method === 'POST' && c.url.endsWith('/valuations'))!.body).toMatchSnapshot('full request body');
  });

  it('shows the device history saved earlier', async () => {
    store.set('be:valuation-history:v1', JSON.stringify([{ ...valuationReply, _id: 'old-1', city: 'Vlore', savedAt: '2026-10-01T10:00:00.000Z' }]));
    const { container } = await renderV1Page();
    expect(textOf(container)).toContain('Vlore');
    expect(calls.some(c => c.url.includes('/valuations/user/history'))).toBe(false);
  });

  it('asks a signed-in user for their server history and merges it in', async () => {
    app.isAuthenticated = true;
    tokenService.setAccessToken?.('token');
    store.set('be:valuation-history:v1', JSON.stringify([{ ...valuationReply, _id: 'old-1', city: 'Vlore' }]));
    const { container } = renderPage();
    await waitFor(() => expect(calls.some(c => c.url.includes('/valuations/user/history?limit=25'))).toBe(true));
    await waitFor(() => expect(textOf(container)).toContain('Durres'));
    expect(textOf(container)).toContain('Vlore');
  });
});
