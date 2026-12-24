/**
 * Characterization tests for the room styler, written before the P3-B3 move and
 * kept unchanged after it: the usage meter, the restyle request and the usage
 * refresh after it. Public entries only.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import RoomStylerModal from '@/src/features/room-styler/RoomStylerModal.lazy';
import { RoomStylerUsageCard } from '@/src/features/room-styler';
import { API_URL } from '@/src/infrastructure/api/config';
import { tokenService } from '@/src/infrastructure/api/tokenService';

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: true }, dispatch: vi.fn() }),
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn(), goBack: vi.fn() }));

type Call = { url: string; method: string; body?: unknown };
let calls: Call[] = [];
let restyle: () => Response;
let usage = { used: 1, limit: 5, remaining: 4, resetDate: '2026-12-31T00:00:00.000Z', isPremium: false };

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  calls = [];
  usage = { used: 1, limit: 5, remaining: 4, resetDate: '2026-12-31T00:00:00.000Z', isPremium: false };
  restyle = () => json(200, { imageDataUrl: 'data:image/png;base64,AAAA', style: 'scandinavian' });
  tokenService.setAccessToken('token');
  vi.mocked(global.fetch).mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const path = url.replace(API_URL, '').split('?')[0];
    if (path === '/ai/room-style/usage') return json(200, usage);
    if (method === 'POST' && path === '/ai/restyle-room') return restyle();
    return json(200, { csrfToken: 't' });
  });
});
afterEach(() => tokenService.clearTokens());

const wrap = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

const usageCalls = () => calls.filter(c => c.url.includes('/ai/room-style/usage'));
const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('room styler modal', () => {
  it('loads the usage, sends the photo and style, shows the result and refreshes the usage', async () => {
    const { container } = wrap(<RoomStylerModal imageUrl="https://media.example.com/p/1/w1920.webp" onClose={vi.fn()} />);
    await waitFor(() => expect(usageCalls()).toHaveLength(1));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(textOf(container)).toMatchSnapshot('before');

    const generate = screen.getAllByRole('button').find(b => !b.hasAttribute('disabled') && /generat|restyle|reimagine|apply/i.test(textOf(b)))!;
    fireEvent.click(generate);
    await waitFor(() => expect(calls.some(c => c.method === 'POST')).toBe(true));
    const post = calls.find(c => c.method === 'POST' && c.url.endsWith('/ai/restyle-room'))!;
    expect(post.body).toMatchSnapshot('request body');
    await waitFor(() => expect(usageCalls().length).toBe(2));
    await waitFor(() => expect(container.querySelector('img[src="data:image/png;base64,AAAA"]')).not.toBeNull());
  });

  it('shows the limit message on a 429', async () => {
    restyle = () => json(429, { message: 'Monthly limit reached' });
    wrap(<RoomStylerModal imageUrl="https://media.example.com/p/1/w1920.webp" onClose={vi.fn()} />);
    await waitFor(() => expect(usageCalls()).toHaveLength(1));
    const generate = screen.getAllByRole('button').find(b => !b.hasAttribute('disabled') && /generat|restyle|reimagine|apply/i.test(textOf(b)))!;
    fireEvent.click(generate);
    expect(await screen.findByText(/limit/i)).toBeInTheDocument();
    await waitFor(() => expect(usageCalls().length).toBe(2));
  });

  it('closes from the close button', () => {
    const onClose = vi.fn();
    wrap(<RoomStylerModal imageUrl="https://media.example.com/p/1/w1920.webp" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('room styler usage card', () => {
  it('shows the monthly usage', async () => {
    const { container } = wrap(<RoomStylerUsageCard />);
    await waitFor(() => expect(usageCalls()).toHaveLength(1));
    await waitFor(() => expect(container.querySelector('.animate-pulse, .animate-shimmer')).toBeNull());
    expect(textOf(container)).toMatchSnapshot();
  });
});
