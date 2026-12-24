/**
 * Characterization tests for the agent profile's logic (`useAgentProfile`),
 * written before the P3-B5 split and kept unchanged after it: what it loads
 * for an agency agent and for an independent one, who counts as the owner,
 * and the sign-in gates and the conversation behind "contact".
 * The network is stubbed at `fetch`. After the split the hook renders inside a
 * QueryClientProvider (a harness change; the assertions are the same).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, renderHook as renderBare, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Agent } from '@/src/shared/types/models';
import { useAgentProfile } from '@/src/features/agents/presentation/hooks/useAgentProfile';

import { conversationsNow } from '@/src/features/messaging';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

type TestUser = { id: string; role: string };
const h = vi.hoisted(() => ({
  user: null as null | TestUser,
  dispatch: vi.fn(),
  navigate: vi.fn(),
  createConversation: vi.fn(async () => ({ id: 'conv1' })),
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: h.user, isAuthenticated: !!h.user, properties: [] },
    dispatch: h.dispatch,
  }),
}));
// The conversations moved from AppContext into the messaging feature: its
// openConversation is mocked here with the same stub, and the inbox request is read from its store.
vi.mock('@/src/features/messaging', async (orig) => ({ ...(await orig<object>()), openConversation: h.createConversation }));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate, goBack: vi.fn() }));
vi.mock('@/src/features/analytics/presentation/hooks/useTrackView', () => ({ useTrackView: () => undefined }));
vi.mock('@/src/features/properties', async (orig) => ({ ...(await orig<object>()), useRealtimeProperties: () => undefined }));

const agencyAgent = {
  id: 'ag-a1', userId: 'u1', agentId: 'A-1', name: 'Arta Agent', agencyId: 'agency1', agencyName: 'Drita Homes',
  city: 'Tirana', country: 'Albania', rating: 4, totalSales: 0, propertiesSold: 0, testimonials: [],
} as unknown as Agent;
const independentAgent = { ...agencyAgent, agencyId: undefined, agencyName: 'Independent Agent' } as unknown as Agent;

let sent: { method: string; path: string; query: string }[] = [];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  h.user = null;
  h.dispatch.mockReset();
  h.navigate.mockReset();
  h.createConversation.mockClear();
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    sent.push({ method: (init?.method ?? 'GET').toUpperCase(), path, query: url.search });
    if (path === '/agencies/agency1') {
      return json({ agency: { _id: 'agency1', name: 'Drita Homes', coverGradient: 'from-a to-b', agents: [
        { _id: 'ag-a1', userId: { _id: 'u1', name: 'Arta Agent' } },
        { _id: 'ag-b2', userId: { _id: 'u2', name: 'Besa Colleague' } },
      ] } });
    }
    if (path === '/agents') {
      return json({ agents: [
        { _id: 'ag-c3', userId: { _id: 'u3', name: 'Cen Same City', city: 'Tirana', country: 'Albania' } },
        { _id: 'ag-d4', userId: { _id: 'u4', name: 'Dua Far Away', city: 'Split', country: 'Croatia' } },
      ] });
    }
    if (path === '/properties') return json({ properties: [], pagination: {} });
    return json({ success: true, achievements: [], credentials: [] });
  }));
});
afterEach(() => vi.unstubAllGlobals());

// The hook now reads through TanStack Query, so it renders inside a fresh client (harness only).
const renderHook = <R,>(hook: () => R) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderBare(hook, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};

const asked = (path: string) => sent.some(r => r.method === 'GET' && r.path === path);

describe('agent profile: loading', () => {
  it('loads the agent\'s active, sold and rented listings', async () => {
    renderHook(() => useAgentProfile({ agent: agencyAgent }));
    await waitFor(() => expect(sent.filter(r => r.path === '/properties')).toHaveLength(3));
    expect(sent.filter(r => r.path === '/properties').map(r => new URLSearchParams(r.query).get('status')).sort())
      .toEqual(['active', 'rented', 'sold']);
    expect(sent.filter(r => r.path === '/properties').every(r => new URLSearchParams(r.query).get('sellerId') === 'u1')).toBe(true);
  });

  it('an agency agent: colleagues from the agency, and its gradient', async () => {
    const { result } = renderHook(() => useAgentProfile({ agent: agencyAgent }));
    await waitFor(() => expect(result.current.headerGradient).toContain('from-a to-b'));
    expect(asked('/agencies/agency1')).toBe(true);
    expect(asked('/agents')).toBe(false);
    expect(result.current.isAgencyAgent).toBe('Drita Homes');
  });

  it('an independent agent: no agency request, other agents are loaded', async () => {
    const { result } = renderHook(() => useAgentProfile({ agent: independentAgent }));
    await waitFor(() => expect(asked('/agents')).toBe(true));
    expect(asked('/agencies/agency1')).toBe(false);
    expect(result.current.isAgencyAgent).toBe(false);
  });
});

describe('agent profile: who is looking', () => {
  it('the agent themself is the owner', () => {
    h.user = { id: 'u1', role: 'agent' };
    const { result } = renderHook(() => useAgentProfile({ agent: agencyAgent }));
    expect(result.current.isOwner).toBeTruthy();
  });

  it('anyone else is not', () => {
    h.user = { id: 'u9', role: 'buyer' };
    const { result } = renderHook(() => useAgentProfile({ agent: agencyAgent }));
    expect(result.current.isOwner).toBeFalsy();
  });
});

describe('agent profile: contact', () => {
  it('a visitor is asked to sign in, nothing else happens', async () => {
    const { result } = renderHook(() => useAgentProfile({ agent: agencyAgent }));
    await act(() => result.current.handleContactAgent());
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
    expect(h.createConversation).not.toHaveBeenCalled();
  });

  it('a signed-in user opens a conversation with the agent\'s user and goes to the inbox', async () => {
    h.user = { id: 'u9', role: 'buyer' };
    const { result } = renderHook(() => useAgentProfile({ agent: agencyAgent }));
    await act(() => result.current.handleContactAgent());
    expect(h.createConversation).toHaveBeenCalledWith({ sellerId: 'u1' });
    expect(conversationsNow().activeConversationId).toBe('conv1');
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/\/inbox$/));
  });

  it('saving the agent needs an account too', async () => {
    const { result } = renderHook(() => useAgentProfile({ agent: agencyAgent }));
    await act(() => result.current.handleSaveAgent());
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
