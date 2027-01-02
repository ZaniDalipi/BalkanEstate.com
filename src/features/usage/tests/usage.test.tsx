/** The usage section on the account page, and the page where staff answer requests. */
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { levelOf, readWanted, type UsageLine } from '../domain/usage';
import type { LimitRequest } from '../domain/limitRequest';

vi.unmock('react-i18next');
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
const { UsageSection, LimitRequestsAdmin } = await import('../index');

const RENEWS = '2027-02-01T12:00:00Z';
const line = (name: UsageLine['name'], more: Partial<UsageLine> = {}): UsageLine =>
  ({ name, allowed: 30, used: 3, left: 27, renewsAt: RENEWS, proHelps: false, mayAsk: true, sharedBy: null, askedAt: null, ...more });
const show = (page: React.ReactElement) => render(<MemoryRouter><QueryClientProvider client={createTestQueryClient()}>{page}</QueryClientProvider></MemoryRouter>);
const posted = () => (apiRequest.mock.calls as [string, { method?: string; body?: unknown }][]).filter(([, options]) => options?.method === 'POST').map(([path, { body }]) => [path, body]);

beforeAll(async () => { await import('@/src/i18n'); });
beforeEach(() => { apiRequest.mockReset(); });

describe('the rules', () => {
  it('is low from 80% and out at the end, and never with no limit', () => {
    expect([[30, 23], [30, 24], [30, 30], [30, 31], [0, 0], [-1, 900]].map(([allowed, used]) => levelOf({ allowed, used }))).toEqual(['fine', 'low', 'out', 'out', 'out', 'fine']);
  });
  it('reads how many more somebody typed', () => {
    expect([' 12 ', ''].map(readWanted)).toEqual([{ ok: true, value: 12 }, { ok: true }]);
    for (const typed of ['0', '-4', '1.5', '1e3', 'ten', '10001']) expect(readWanted(typed)).toEqual({ ok: false });
  });
});

describe('what you have used', () => {
  it('shows placeholders, then every limit with its own "Request more"', async () => {
    apiRequest.mockResolvedValue({ data: [
      line('listings'), line('saved_searches', { allowed: 3, used: 3, renewsAt: null, proHelps: true }), line('ai_messages', { allowed: -1, used: 0, mayAsk: false }),
      line('promotion_coupons', { allowed: 5, used: 1, sharedBy: 'Adria Homes', mayAsk: false }), line('ai_insights', { askedAt: '2027-01-02T10:00:00Z' }),
      line('room_styles', { allowed: 0, used: 0 }),
    ] });
    show(<UsageSection />);
    expect(screen.getByTestId('usage-loading')).toBeInTheDocument();
    const searches = await screen.findByRole('listitem', { name: 'Saved searches' });
    expect(within(searches).getByText('3 of 3 used')).toBeInTheDocument();
    expect(within(searches).getByRole('button', { name: 'Request more: Saved searches' })).toBeInTheDocument();
    const messages = screen.getByRole('listitem', { name: 'AI messages' });
    expect(within(messages).getByText('Unlimited')).toBeInTheDocument();
    expect(within(messages).queryByRole('button')).toBeNull();
    const coupons = screen.getByRole('listitem', { name: 'Promotion coupons' });
    expect(within(coupons).getByText('Shared in Adria Homes · New ones on 1 February 2027')).toBeInTheDocument();
    expect(within(coupons).queryByRole('button')).toBeNull();
    expect(within(screen.getByRole('listitem', { name: 'Neighborhood insights' })).getByText(/You asked for more on 2 January 2027/)).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'AI room styles' })).toHaveTextContent(/Not in your plan(?!.*New ones)/);
    expect(screen.queryByRole('listitem', { name: 'Listings' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Get Pro' })).toBeInTheDocument();
  });

  it('says so when it cannot be read, and tries again', async () => {
    apiRequest.mockRejectedValue(new Error('offline'));
    show(<UsageSection />);
    const alert = await screen.findByRole('alert', undefined, { timeout: 4000 });
    apiRequest.mockResolvedValue({ data: [line('room_styles')] });
    fireEvent.click(within(alert).getByRole('button', { name: 'Try Again' }));
    expect(await screen.findByText('3 of 30 used')).toBeInTheDocument();
  });

  it('does not blame the connection when the server answered with an error', async () => {
    apiRequest.mockRejectedValue(Object.assign(new Error('Route not found'), { statusCode: 404 }));
    show(<UsageSection />);
    expect(await screen.findByRole('alert', undefined, { timeout: 4000 })).toHaveTextContent(/problem on our side \(error 404\)\. We keep trying/);
  });
});

describe('answering requests in admin', () => {
  const request: LimitRequest = {
    id: 'r1', name: 'ai_insights', status: 'open', askedAt: '2027-01-02T10:00:00Z', wanted: 10, message: 'For my clients',
    person: { id: 'u', name: 'Ana Petrova', email: 'ana@try.test', plan: 'Pro Monthly' }, now: { allowed: 30, used: 30, renewsAt: RENEWS },
  };
  const list = (items: LimitRequest[]) => ({ items, total: items.length, page: 1, pageSize: 20 });
  const answers = (post: () => Promise<unknown>) => apiRequest.mockImplementation((_path: string, options?: { method?: string }) => (options?.method === 'POST' ? post() : Promise.resolve(list([request]))));

  it('names who asks, and adds the number they want', async () => {
    answers(async () => ({ request }));
    show(<LimitRequestsAdmin />);
    const card = await screen.findByRole('listitem', { name: 'Ana Petrova: Neighborhood insights' });
    expect(card).toHaveTextContent('wants 10 more');
    expect(card).toHaveTextContent('Pro Monthly · 30 of 30 used');
    fireEvent.click(within(card).getByRole('button', { name: 'Add more' }));
    const field = screen.getByLabelText('How many more?');
    expect(field).toHaveValue('10');
    fireEvent.change(field, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add them' }));
    expect(screen.getByText('Enter a whole number from 1 to 10000.')).toBeInTheDocument();
    fireEvent.change(field, { target: { value: '15' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add them' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(posted()).toEqual([['/admin/limit-requests/r1/grant', { amount: 15 }]]);
  });

  it('declines with a reason, and says when somebody else was faster', async () => {
    answers(async () => { throw Object.assign(new Error('x'), { statusCode: 409, code: 'ALREADY_ANSWERED' }); });
    show(<LimitRequestsAdmin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Decline' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Get Pro first' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Decline' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Somebody already answered this request.');
    expect(posted()).toEqual([['/admin/limit-requests/r1/decline', { reason: 'Get Pro first' }]]);
  });

  it('says so when nobody waits', async () => {
    apiRequest.mockResolvedValue(list([]));
    show(<LimitRequestsAdmin />);
    expect(await screen.findByText('Nobody is waiting for an answer.')).toBeInTheDocument();
  });
});
