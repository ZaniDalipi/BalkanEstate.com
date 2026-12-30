/** The window that cancels a plan: a plan from a free coupon never offers money back. */
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, text?: unknown) => (typeof text === 'string' ? text : (text as { defaultValue?: string } | undefined)?.defaultValue ?? key),
    i18n: { language: 'en' },
  }),
}));
vi.mock('@/context/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: { id: 'u1', role: 'agent', primaryRole: 'agent' } }, dispatch: vi.fn() }),
}));

const { default: SubscriptionManagement } = await import('@/components/shared/SubscriptionManagement');

const plan = { productId: 'pro_monthly', name: 'Pro Monthly', price: 25, billingPeriod: 'monthly', features: [] };
const day = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const openCancel = async (price: number | undefined) => {
  const subscription = { _id: 's1', userId: 'u1', store: 'web', productId: 'pro_monthly', status: 'active', autoRenewing: true, startDate: day(-1), renewalDate: day(30), expirationDate: day(30), price, currency: 'EUR' };
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    new Response(JSON.stringify(String(url).includes('/subscriptions/current') ? { subscription, product: plan } : { products: [plan] }), { headers: { 'Content-Type': 'application/json' } })));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SubscriptionManagement userId="u1" />
    </QueryClientProvider>,
  );
  fireEvent.click(await waitFor(() => screen.getByRole('button', { name: 'Cancel Plan' })));
};

describe('cancelling a plan', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it.each([0, undefined])('promises no money back when %s was paid', async (price) => {
    await openCancel(price);
    expect(screen.getByText(/there is no refund/)).toBeTruthy();
    expect(screen.queryByText('Refund Available')).toBeNull();
    expect(screen.queryByText(/get €/)).toBeNull();
  });
});
