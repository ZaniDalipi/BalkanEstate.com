/**
 * Characterization tests for the agency creation dialog (opened from the
 * seller's Enterprise form), written before its split (P3-B5b) and kept
 * unchanged after it: the prefill, the step checks, creating at once with
 * Enterprise, and handing over to payment without it.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { AgencyCreationModal } from '@/src/features/agencies';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const h = vi.hoisted(() => ({
  user: null as null | Record<string, unknown>,
  dispatch: vi.fn(),
  navigate: vi.fn(),
  checkAuthStatus: vi.fn(async () => undefined),
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: h.user, isAuthenticated: !!h.user, pendingAgencyData: null },
    dispatch: h.dispatch,
    checkAuthStatus: h.checkAuthStatus,
  }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate }));
vi.mock('@/src/features/seller', async (orig) => ({ ...(await orig<object>()), MapLocationPicker: () => null }));
vi.mock('@/src/features/payments/PaymentWindow.lazy', () => ({
  default: (p: { isOpen: boolean; planName: string }) => (p.isOpen ? <div>payment-window:{p.planName}</div> : null),
}));

const AGENT = {
  id: 'u1', role: 'agent', email: 'agent@example.com', phone: '+355691234567',
  city: 'Tirana', country: 'Albania', agencyName: 'Drita Homes', licenseNumber: 'LIC-1',
};

let sent: { method: string; path: string; body: unknown }[] = [];
beforeEach(() => {
  sent = [];
  h.dispatch.mockReset();
  h.navigate.mockReset();
  vi.spyOn(tokenService, 'getAccessToken').mockReturnValue('test-token');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    sent.push({ method, path, body: typeof init?.body === 'string' ? JSON.parse(init.body) : null });
    const body = method === 'POST' && path === '/agencies'
      ? { agency: { _id: 'ag9', slug: 'drita-homes', name: 'Drita Homes' } }
      : { products: [] };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderAs = (user: Record<string, unknown>, onAgencyCreated = vi.fn()) => {
  h.user = user;
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><AgencyCreationModal isOpen onClose={vi.fn()} onAgencyCreated={onAgencyCreated} /></MemoryRouter>
    </QueryClientProvider>,
  );
  return onAgencyCreated;
};
const nameInput = () => screen.getByPlaceholderText('agents:agencyCreation.placeholders.agencyName') as HTMLInputElement;
const next = () => fireEvent.click(screen.getByText('common:next'));

describe('agency creation dialog', () => {
  it('fills in what the user\'s profile knows', () => {
    renderAs(AGENT);
    expect(nameInput().value).toBe('Drita Homes');
  });

  it('a step with a missing required field stays, naming the field', () => {
    renderAs({ ...AGENT, agencyName: '' });
    next();
    expect(screen.getByText('agents:agencyCreation.validation.nameRequired')).toBeTruthy();
    fireEvent.change(nameInput(), { target: { value: 'Besa' } });
    next();
    expect(screen.queryByPlaceholderText('agents:agencyCreation.placeholders.agencyName')).toBeNull();
  });

  it('with Enterprise it creates the agency at once and opens its page', async () => {
    const onCreated = renderAs({ ...AGENT, isEnterpriseTier: true, subscriptionStatus: 'active' });
    next(); next(); next(); next();
    fireEvent.click(screen.getByText('agents:agencyCreation.buttons.create'));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('ag9'));
    const create = sent.find(r => r.method === 'POST' && r.path === '/agencies');
    expect(create?.body).toMatchObject({ name: 'Drita Homes', city: 'Tirana', country: 'Albania', email: 'agent@example.com', licenseNumber: 'LIC-1' });
    expect(h.checkAuthStatus).toHaveBeenCalled();
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/drita-homes$/));
    expect(h.dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'SHOW_ALERT' }));
  });

  it('without Enterprise it keeps the agency and opens the payment', async () => {
    renderAs(AGENT);
    next(); next(); next(); next();
    fireEvent.click(screen.getByText('agents:agencyCreation.buttons.continueToPayment'));

    expect(await screen.findByText('payment-window:Enterprise')).toBeTruthy();
    expect(h.dispatch).toHaveBeenCalledWith({
      type: 'SET_PENDING_AGENCY_DATA',
      payload: expect.objectContaining({ name: 'Drita Homes', yearsInBusiness: undefined }),
    });
    expect(sent.some(r => r.method === 'POST' && r.path === '/agencies')).toBe(false);
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
