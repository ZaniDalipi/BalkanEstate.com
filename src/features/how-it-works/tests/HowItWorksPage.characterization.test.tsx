/**
 * Characterization of the How it works page before its split: every tab's
 * markup (snapshots, with fixed prices and one admin-managed video), the
 * videos request, the unknown-tab fallback and the tab links.
 * The test i18n setup renders translation keys, so texts are keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import HowItWorksPage from '@/src/features/how-it-works/HowItWorksPage.page';

const h = vi.hoisted(() => {
  const product = (over: Record<string, unknown> = {}) => ({ listingsLimit: 25, promotionCoupons: 3, teamMembersLimit: 10, ...over });
  return {
    navigate: vi.fn(),
    prices: {
      enterprise: { price: 999, billingPeriod: 'year', name: 'Enterprise', features: ['{listingsLimit} listings', '{teamMembersLimit} agents', { name: 'Object feature' }], product: product() },
      sellerPro: { monthlyPrice: 19, monthlyBillingPeriod: 'month', yearlyPrice: 149, monthlyFeatures: ['{listingsLimit} listings', '{promotionCoupons} coupons'], productMonthly: product() },
      sellerFree: { price: 0, features: ['{listingsLimit} free listings'], product: product({ listingsLimit: 3 }) },
      agentPro: { monthlyPrice: 29, monthlyBillingPeriod: 'month', yearlyPrice: 249, monthlyFeatures: ['Agent {listingsLimit}'], productMonthly: product() },
      agencyAgent: { price: 0, features: ['Agency perk'], product: undefined },
      buyerFree: { price: 0, features: undefined, product: undefined },
      buyerPro: { price: 4.99, billingPeriod: 'month', trialPeriodDays: 7, features: ['Alerts'], product: product() },
    } as Record<string, unknown>,
    isLoading: false,
  };
});

vi.mock('@/src/app/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/router/navigation')>()),
  navigate: h.navigate,
}));
vi.mock('@/src/shared/query/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/shared/query/hooks')>()),
  useHowItWorksPrices: () => ({ prices: h.prices, isLoading: h.isLoading }),
}));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => <footer data-testid="footer" /> }));
vi.mock('@/src/features/pricing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/pricing')>()),
  PromotionWeeklyPrice: ({ tier }: { tier: string }) => <span data-testid={`weekly-${tier}`} />,
}));

const VIDEOS = {
  'getting-started': [{ _id: 'v1', key: 'getting-started-account', url: 'https://cdn.example.test/v/account.mp4', title: 'Make an account', subsection: 'getting-started' }],
  sellers: [{ _id: 'v2', key: 'sellers-listing', url: 'https://www.youtube.com/embed/abc', title: 'List a home', description: 'Step by step', subsection: 'sellers' }],
};
let requests: string[];

// Harness: the videos are a query since the split, so the page renders inside a query client.
const renderAt = (path: string) => render(
  <QueryClientProvider client={new QueryClient()}>
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/how-it-works/:tab" element={<HowItWorksPage />} />
    </Routes>
  </MemoryRouter>
  </QueryClientProvider>,
);

beforeEach(() => {
  h.navigate.mockClear();
  requests = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    requests.push(new URL(String(input), 'http://localhost').pathname);
    return new Response(JSON.stringify(VIDEOS), { status: 200, headers: { 'content-type': 'application/json' } });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const waitForVideos = () => waitFor(() => expect(screen.getAllByText('List a home').length).toBeGreaterThan(0));

describe('How it works page (characterization)', () => {
  it.each(['getting-started', 'premium-features', 'agencies', 'agents', 'buyers', 'sellers'])('renders the %s tab', async (tab) => {
    const { container } = renderAt(`/how-it-works/${tab}`);
    await waitForVideos();
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('asks for the admin-managed videos once', async () => {
    renderAt('/how-it-works');
    await waitForVideos();
    expect(requests.filter((p) => p.endsWith('/site-content/how-it-works'))).toHaveLength(1);
  });

  it('shows the getting-started tab for an unknown or missing tab', async () => {
    const a = renderAt('/how-it-works/nope');
    await waitForVideos();
    const unknown = a.container.innerHTML;
    a.unmount();
    const b = renderAt('/how-it-works/getting-started');
    await waitForVideos();
    expect(unknown).toBe(b.container.innerHTML);
  });

  it('shows the fallbacks when the videos fail to load', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 500 })));
    const { container } = renderAt('/how-it-works/getting-started');
    await waitFor(() => expect(screen.getByTestId('footer')).toBeTruthy());
    expect(screen.queryByText('List a home')).toBeNull();
    expect(container.querySelectorAll('video')).toHaveLength(0);
  });

  it('a tab button opens that tab\'s address', async () => {
    renderAt('/how-it-works');
    await waitForVideos();
    fireEvent.click(screen.getByRole('button', { name: /howItWorks:tabs.forSellers/ }));
    expect(h.navigate).toHaveBeenCalledWith('/how-it-works/sellers');
  });
});
