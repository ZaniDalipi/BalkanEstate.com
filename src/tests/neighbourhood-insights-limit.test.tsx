/**
 * Who runs into an AI limit is told what is used up, when new ones start and what helps.
 * "Too many at once" is something else: that is over in a minute.
 */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

vi.unmock('react-i18next');
const { apiRequest, navigate } = vi.hoisted(() => ({ apiRequest: vi.fn(), navigate: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
vi.mock('@/src/app/router/navigation', async (original) => ({ ...(await original<object>()), navigate }));
vi.mock('@/context/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: true, currentUser: { id: 'u1' } }, dispatch: vi.fn() }),
}));
const { NeighborhoodInsights } = await import('@/src/components/property/NeighborhoodInsights');

const askAndGet429 = (details: object) => {
  apiRequest.mockImplementation(async (path: string, options?: { method?: string }) => {
    if (path === '/neighborhood-insights') throw Object.assign(new Error('English server text'), { statusCode: 429, details });
    if (path === '/my-usage/requests' && options?.method === 'POST') return { data: { name: 'ai_insights', askedAt: '2027-01-02T10:00:00Z' } };
    return { data: [{ name: 'ai_insights', allowed: 30, used: 30, left: 0, renewsAt: '2027-02-01T00:00:00Z', proHelps: false, mayAsk: true, sharedBy: null, askedAt: null }] };
  });
  render(<QueryClientProvider client={createTestQueryClient()}><NeighborhoodInsights lat={41.33} lng={19.82} address="Rruga 1" city="Tirana" country="Albania" /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: /Generate/ }));
};

describe('neighbourhood insights at a limit', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => { vi.clearAllMocks(); });

  it('says that all are used, when new ones start, and sends a request for more', async () => {
    askAndGet429({ used: 30, limit: 30, resetDate: '2027-02-01T00:00:00Z', isSubscribed: true });
    expect(await screen.findByText("You've used all 30 insights for this month")).toBeInTheDocument();
    expect(screen.getByText(/New ones start on 1 February 2027/)).toBeInTheDocument();
    expect(screen.queryByText(/English server text|try again/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Get Pro' })).toBeNull();

    fireEvent.click(await screen.findByRole('button', { name: /Request more/ }));
    fireEvent.change(screen.getByLabelText('How many more? (optional)'), { target: { value: '1.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(screen.getByText(/Enter a whole number/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('How many more? (optional)'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(await screen.findByText(/You asked for more on 2 January 2027/)).toBeInTheDocument();
    expect(apiRequest).toHaveBeenCalledWith('/my-usage/requests', expect.objectContaining({ body: { name: 'ai_insights', wanted: 10 } }));
  });

  it('offers Pro to somebody without a plan', async () => {
    askAndGet429({ used: 3, limit: 3, resetDate: '2027-02-01T00:00:00Z', isSubscribed: false });
    fireEvent.click(await screen.findByRole('button', { name: 'Get Pro' }));
    expect(navigate).toHaveBeenCalledWith('/subscribe');
  });

  it('says to wait a minute when it was too many at once', async () => {
    askAndGet429({ code: 'AI_ACCOUNT_LIMIT' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Wait a minute');
    expect(screen.getByRole('button', { name: /Try Again/i })).toBeInTheDocument();
    expect(screen.queryByText(/used all/)).toBeNull();
  });
});
