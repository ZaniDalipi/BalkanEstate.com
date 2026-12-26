import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import InteractionHeatmap from './InteractionHeatmap';
import { conversionRate } from './heatmap/HeatmapFunnel';
import { readablePath } from './heatmap/HeatmapCards';

const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', () => ({ apiRequest }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ i18n: { language: 'en' }, t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key) }),
}));

const funnel = { pricingPageViews: 40, subscribeButtonClicks: 8, modalOpened: 6, checkoutStarted: 3, completed: 2 };
const answer = {
  pageViews: [{ path: '/search', views: 90, uniqueVisitors: 31 }],
  buttonClicks: [{ button: 'message_seller', page: '/property/flat', clicks: 12 }],
  userFlows: [{ flow: '/ → /search', count: 17 }],
  deviceBreakdown: { mobile: 75, desktop: 25 },
  subscriptionFunnel: funnel,
};
const show = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><InteractionHeatmap /></QueryClientProvider>,
);
const card = (title: string) => within(screen.getByRole('heading', { name: title }).closest('section')!);

describe('the heatmap page', () => {
  beforeEach(() => apiRequest.mockReset());

  it('shows placeholders, then what visitors did', async () => {
    apiRequest.mockResolvedValue(answer);
    show();
    expect(screen.getByRole('status', { name: 'Loading heatmap…' })).toBeInTheDocument();
    expect(await screen.findByText('25.0%')).toBeInTheDocument();
    expect(card('Top Pages').getByText('/search')).toBeInTheDocument();
    expect(card('Top Button Clicks').getByText('Message the seller')).toBeInTheDocument();
    expect(card('Device Breakdown').getByText('Phone')).toBeInTheDocument();
    expect(card('Common User Flows').getByText('/ → /search')).toBeInTheDocument();
  });

  it('asks again for another time', async () => {
    apiRequest.mockResolvedValue(answer);
    show();
    await screen.findByText('25.0%');
    fireEvent.click(screen.getByRole('button', { name: 'Month' }));
    expect(await screen.findByText('25.0%')).toBeInTheDocument();
    expect(apiRequest.mock.calls.map(([url]) => url)).toEqual(['/analytics/heatmap?dateRange=week', '/analytics/heatmap?dateRange=month']);
  });

  it('says when it could not be loaded and tries again', async () => {
    apiRequest.mockRejectedValueOnce(new Error('offline'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load analytics data');
    apiRequest.mockResolvedValueOnce(answer);
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(await screen.findByText('25.0%')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

it('knows no rate while nobody chose a plan', () => {
  expect(conversionRate({ ...funnel, subscribeButtonClicks: 0 })).toBe('–');
  expect(conversionRate({ ...funnel, subscribeButtonClicks: 1 })).toBe('100.0%');
});

it('shows an address as it is read', () => {
  expect(readablePath('/agents/%D0%B0%D0%BD%D0%B0')).toBe('/agents/ана');
  expect(readablePath('/agents/%E0%A4')).toBe('/agents/%E0%A4');
});
