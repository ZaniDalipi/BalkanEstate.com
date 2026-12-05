/**
 * Characterization tests for the agents page, written before the P3-B5 move
 * and kept unchanged after it: the requests it starts with, the order of the
 * agents, the client-side search, the "find me an agent" request, and an
 * agent link that is not in the list.
 * The network is stubbed at `fetch`. After the split the page reads through
 * TanStack Query, so it renders inside a fresh QueryClientProvider (a harness
 * change; the assertions are the same).
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AgentsPage from '@/src/features/agents/AgentsPage.page';

const h = vi.hoisted(() => ({ dispatch: vi.fn() }));
vi.mock('@/context/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: null, isAuthenticated: false }, dispatch: h.dispatch }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn(), goBack: vi.fn() }));
vi.mock('@/src/components/seo', async (orig) => ({ ...(await orig<object>()), SEO: () => null }));
vi.mock('@/src/features/promo', async (orig) => ({ ...(await orig<object>()), AdSlot: () => null }));
vi.mock('@/components/shared/Footer', () => ({ default: () => null }));
// The profile has its own tests; here it only has to be the page shown.
vi.mock('@/src/features/agents/presentation/pages/AgentProfilePage', () => ({
  default: ({ agent }: { agent: { name: string } }) => <div>profile of {agent.name}</div>,
}));

/** An agent as the API sends it: the user's details populated under `userId`. */
const agent = (id: string, name: string, rating: number, extra: Record<string, unknown> = {}) => ({
  _id: id, agentId: id, rating, userId: { _id: `u-${id}`, name, city: 'Tirana', country: 'Albania' }, ...extra,
});

type Sent = { method: string; path: string; query: URLSearchParams; body: unknown };
let sent: Sent[] = [];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  h.dispatch.mockReset();
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const raw = init?.body;
    sent.push({ method: (init?.method ?? 'GET').toUpperCase(), path, query: url.searchParams, body: typeof raw === 'string' ? JSON.parse(raw) : null });
    if (path === '/agents') {
      return json({ agents: [agent('a1', 'Arta Low', 3.1), agent('a2', 'Besnik High', 4.9, { specializations: ['villas'] })] });
    }
    if (path === '/agents/x9') return json({ agent: agent('x9', 'Xhoni Elsewhere', 4) });
    if (path === '/agencies') return json({ agencies: [] });
    return json({ success: true });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const renderAt = (url = '/agents') =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/agents/:agentId" element={<AgentsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('agents page', () => {
  it('asks for 100 agents and 12 agencies', async () => {
    renderAt();
    await screen.findAllByText('Besnik High');
    expect(Object.fromEntries(sent.find(r => r.path === '/agents')!.query)).toEqual({ limit: '100' });
    expect(Object.fromEntries(sent.find(r => r.path === '/agencies')!.query)).toEqual({ limit: '12' });
  });

  it('lists the best rated first', async () => {
    renderAt();
    await screen.findAllByText('Besnik High');
    const names = screen.getAllByText(/^(Arta Low|Besnik High)$/).map(n => n.textContent);
    expect(names[0]).toBe('Besnik High');
  });

  it('searching filters the loaded agents without a new request', async () => {
    renderAt();
    await screen.findAllByText('Besnik High');
    const requests = sent.filter(r => r.path === '/agents').length;
    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'villas' } });
    await waitFor(() => expect(screen.queryAllByText('Arta Low')).toHaveLength(0));
    expect(screen.getAllByText('Besnik High').length).toBeGreaterThan(0);
    expect(sent.filter(r => r.path === '/agents').length).toBe(requests);
  });

  it('"find me an agent" sends the request as typed', async () => {
    renderAt();
    await screen.findAllByText('Besnik High');
    fireEvent.change(screen.getByPlaceholderText('agents:contact.emailPlaceholder'), { target: { value: 'ana@example.test' } });
    fireEvent.change(screen.getByPlaceholderText('agents:contact.locationPlaceholder'), { target: { value: 'Durres' } });
    fireEvent.change(screen.getByPlaceholderText('agents:contact.propertyDescriptionPlaceholder'), { target: { value: 'A flat by the sea' } });
    fireEvent.submit(screen.getByPlaceholderText('agents:contact.emailPlaceholder').closest('form')!);
    await waitFor(() => expect(sent.some(r => r.method === 'POST' && r.path === '/agent-requests')).toBe(true));
    expect(sent.find(r => r.path === '/agent-requests')!.body).toEqual({
      email: 'ana@example.test', phone: '', location: 'Durres', propertyDescription: 'A flat by the sea',
    });
  });

  it('an agent link outside the list loads that agent and shows the profile', async () => {
    renderAt('/agents/x9');
    expect(await screen.findByText('profile of Xhoni Elsewhere')).toBeTruthy();
    expect(sent.some(r => r.method === 'GET' && r.path === '/agents/x9')).toBe(true);
  });

  it('an agent link inside the list shows the profile without another request', async () => {
    renderAt('/agents/a1');
    expect(await screen.findByText('profile of Arta Low')).toBeTruthy();
    expect(sent.some(r => r.path === '/agents/a1')).toBe(false);
  });
});
