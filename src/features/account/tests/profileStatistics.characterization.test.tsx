/**
 * Characterization tests for the account's statistics tab, written before the
 * P3-B5c split and kept unchanged after it: what is asked for on load and on
 * refresh, the numbers shown, the sales history with its filters, and who may
 * download it as CSV. The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import ProfileStatistics from '@/src/features/account/presentation/stats/ProfileStatistics';

type TestUser = {
  id: string; name: string; role: string; listingsCount?: number; totalListingsCreated?: number;
  agencyName?: string; licenseVerified?: boolean; licenseNumber?: string; subscriptionPlan?: string; isSubscribed?: boolean;
};

const AGENT: TestUser = { id: 'a1', name: 'Arta', role: 'agent', listingsCount: 4, totalListingsCreated: 9, agencyName: 'Drita Homes', licenseVerified: true, licenseNumber: 'RS-1' };
const SELLER: TestUser = { id: 's1', name: 'Sara', role: 'private_seller', listingsCount: 2, totalListingsCreated: 3 };

const STATS = { activeListings: 5, totalListings: 12, totalViews: 15400, totalSaves: 320, totalInquiries: 7, propertiesSold: 3, totalSalesValue: 2_350_000 };

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const SALES = [
  { _id: 's1', propertyTitle: 'Sea flat', propertyAddress: 'Rr. 1', propertyCity: 'Durrës', propertyCountry: 'Albania', propertyType: 'apartment', salePrice: 90_000, currency: 'EUR', soldAt: daysAgo(2), beds: 2, totalViews: 1, totalSaves: 1, daysOnMarket: 10 },
  { _id: 's2', propertyTitle: 'Hill house', propertyAddress: 'Rr. 2', propertyCity: 'Tirana', propertyCountry: 'Albania', propertyType: 'house', salePrice: 260_000, currency: 'EUR', soldAt: daysAgo(400), totalViews: 1, totalSaves: 1, daysOnMarket: 30 },
  { _id: 's3', propertyTitle: 'Big villa', propertyAddress: 'Rr. 3', propertyCity: 'Budva', propertyCountry: 'Montenegro', propertyType: 'villa', salePrice: 2_000_000, currency: 'EUR', soldAt: daysAgo(800), totalViews: 1, totalSaves: 1, daysOnMarket: 80 },
];

type Sent = { method: string; path: string; search: string };
let sent: Sent[] = [];
let syncFails = false;
let subscription: unknown = null;
let syncedStats = STATS;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  syncFails = false;
  subscription = null;
  syncedStats = STATS;
  vi.spyOn(tokenService, 'getAccessToken').mockReturnValue('test-token');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    sent.push({ method: (init?.method ?? 'GET').toUpperCase(), path, search: url.search });
    if (path === '/auth/sync-stats') return syncFails ? json({ message: 'no' }, 500) : json({ stats: syncedStats });
    if (path === '/auth/my-stats') return json({ stats: { ...STATS, totalViews: 99 } });
    if (path === '/subscriptions/current') return json({ subscription });
    if (path === '/sales-history/my-sales') {
      return json({ sales: SALES, summary: {}, pagination: { page: 1, limit: 50, total: 60, pages: 2 } });
    }
    return json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderFor = (user: TestUser) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ProfileStatistics user={user as never} />
  </QueryClientProvider>,
);
const asked = (method: string, path: string) => sent.filter(r => r.method === method && r.path === path).length;

describe('loading the numbers', () => {
  it('brings the counts up to date first, and asks for the plan', async () => {
    renderFor(AGENT);
    expect(await screen.findByText('account:statistics.title')).toBeInTheDocument();
    expect(asked('POST', '/auth/sync-stats')).toBe(1);
    expect(asked('GET', '/auth/my-stats')).toBe(0);
    expect(asked('GET', '/subscriptions/current')).toBe(1);
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('15K')).toBeInTheDocument();
    expect(screen.getByText('320')).toBeInTheDocument();
    expect(screen.getByText('€2.4M')).toBeInTheDocument();
    expect(screen.getByText('account:statistics.agencyPerformance')).toBeInTheDocument();
  });

  it('reads the stored counts when the update fails', async () => {
    syncFails = true;
    renderFor(AGENT);
    expect(await screen.findByText('99')).toBeInTheDocument();
    expect(asked('GET', '/auth/my-stats')).toBe(1);
  });

  it('shows the listing counts it already has when nothing can be read', async () => {
    syncFails = true;
    vi.mocked(fetch).mockImplementation(async () => json({ message: 'down' }, 500));
    renderFor(AGENT);
    expect(await screen.findByText('4')).toBeInTheDocument();
  });

  it('shows the sales cards to agents only', async () => {
    renderFor(SELLER);
    expect(await screen.findByText('account:statistics.totalInquiries')).toBeInTheDocument();
    expect(screen.queryByText('account:statistics.propertiesSold')).toBeNull();
  });

  it('tells buyers the numbers are for sellers', async () => {
    renderFor({ ...SELLER, role: 'buyer' });
    expect(await screen.findByText('account:statistics.availableForSellers')).toBeInTheDocument();
  });

  it('refreshes by updating the counts again', async () => {
    renderFor(AGENT);
    await screen.findByText('5');
    syncedStats = { ...STATS, activeListings: 6 };
    fireEvent.click(screen.getByRole('button', { name: 'account:statistics.refresh' }));
    expect(await screen.findByText('6')).toBeInTheDocument();
    expect(asked('POST', '/auth/sync-stats')).toBe(2);
  });
});

describe('sales history', () => {
  const open = async (user: TestUser = AGENT) => {
    renderFor(user);
    fireEvent.click(await screen.findByRole('button', { name: 'account:statistics.viewHistory' }));
    await screen.findByText('Sea flat');
  };

  it('is asked for on demand, and hidden again', async () => {
    renderFor(AGENT);
    await screen.findByText('5');
    expect(asked('GET', '/sales-history/my-sales')).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'account:statistics.viewHistory' }));
    await screen.findByText('Sea flat');
    const ask = sent.find(r => r.path === '/sales-history/my-sales')!;
    expect(new URLSearchParams(ask.search).get('limit')).toBe('50');
    expect(screen.getByText('account:statistics.showingOfTotalSales')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'account:statistics.hideHistory' }));
    expect(screen.queryByText('Sea flat')).toBeNull();
  });

  it('sums what it shows', async () => {
    await open();
    expect(screen.getAllByText('€2.4M')).toHaveLength(2); // the stat card and the total revenue
    expect(screen.getByText('€783K')).toBeInTheDocument(); // average sale price
    expect(screen.getByText('40')).toBeInTheDocument(); // average days on market
  });

  it('filters by type, date and price, and clears the filters', async () => {
    await open();
    const [type, date, price] = screen.getAllByRole('combobox');
    fireEvent.change(type, { target: { value: 'house' } });
    expect(screen.queryByText('Sea flat')).toBeNull();
    expect(screen.getByText('Hill house')).toBeInTheDocument();
    fireEvent.change(type, { target: { value: 'all' } });
    fireEvent.change(date, { target: { value: 'thisYear' } });
    expect(screen.queryByText('Hill house')).toBeNull();
    fireEvent.change(date, { target: { value: 'all' } });
    fireEvent.change(price, { target: { value: 'over1m' } });
    expect(screen.getByText('Big villa')).toBeInTheDocument();
    expect(screen.queryByText('Sea flat')).toBeNull();
    expect(screen.getByText('account:statistics.showingOfSales')).toBeInTheDocument();
    fireEvent.change(price, { target: { value: '100k-500k' } });
    expect(screen.getByText('Hill house')).toBeInTheDocument();
    fireEvent.change(price, { target: { value: 'under100k' } });
    fireEvent.change(type, { target: { value: 'land' } });
    expect(screen.getByText('account:statistics.noSalesMatchFilters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'account:statistics.clearFilters' }));
    expect(screen.getByText('Sea flat')).toBeInTheDocument();
    expect(screen.getByText('Big villa')).toBeInTheDocument();
  });

  describe('CSV download', () => {
    const csvText = async () => {
      let blob: Blob | null = null;
      vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { blob = b as Blob; return 'blob:csv'; });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
      fireEvent.click(screen.getByRole('button', { name: 'account:statistics.downloadCSV' }));
      expect(click).toHaveBeenCalled();
      return blob ? (blob as Blob).text() : '';
    };

    it('is locked without a paid plan', async () => {
      await open();
      expect(screen.queryByRole('button', { name: 'account:statistics.downloadCSV' })).toBeNull();
      expect(screen.getByText('account:statistics.proEnterprise')).toBeInTheDocument();
    });

    it.each([
      ['a pro plan on the user', { subscriptionPlan: 'Pro_Monthly' }, null],
      ['a subscribed user', { isSubscribed: true }, null],
      ['an active enterprise subscription', {}, { productId: 'enterprise_yearly', status: 'active', expirationDate: '2999-01-01' }],
      ['a grace-period premium subscription', {}, { productId: 'premium', status: 'grace', expirationDate: '2999-01-01' }],
    ])('is offered for %s', async (_label, extra, sub) => {
      subscription = sub;
      await open({ ...AGENT, ...extra });
      expect(await screen.findByRole('button', { name: 'account:statistics.downloadCSV' })).toBeInTheDocument();
    });

    it.each([
      ['expired', { productId: 'pro_monthly', status: 'active', expirationDate: '2000-01-01' }],
      ['cancelled', { productId: 'pro_monthly', status: 'cancelled', expirationDate: '2999-01-01' }],
      ['free', { productId: 'free', status: 'active', expirationDate: '2999-01-01' }],
    ])('stays locked for a %s subscription', async (_label, sub) => {
      subscription = sub;
      await open();
      await waitFor(() => expect(asked('GET', '/subscriptions/current')).toBe(1));
      expect(screen.queryByRole('button', { name: 'account:statistics.downloadCSV' })).toBeNull();
    });

    it('writes the filtered sales, text quoted and numbers bare', async () => {
      await open({ ...AGENT, isSubscribed: true });
      fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'apartment' } });
      const lines = (await csvText()).split('\n');
      expect(lines[0]).toBe('Title,Address,City,Country,Type,Beds,Baths,Sqft,Sale Price,Days on Market,Sold Date');
      expect(lines).toHaveLength(2);
      expect(lines[1]).toBe(`"Sea flat","Rr. 1","Durrës","Albania","apartment",2,"","",90000,10,"${new Date(SALES[0].soldAt).toLocaleDateString()}"`);
    });
  });
});
