import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgencyRoute } from '../AgencyRoute';

vi.mock('@/src/app/navigation/routePreload', () => ({
  routeImporters: { agencyDetail: async () => ({ default: ({ agency, loaded }: { agency: { name: string }; loaded?: { properties: unknown[]; isFresh: boolean } }) => (
    <h1>{agency.name} {loaded ? `${loaded.properties.length} homes, ${loaded.isFresh ? 'fresh' : 'old'}` : 'passed along'}</h1>
  ) }) },
}));
vi.mock('@/src/app/components/QueryErrorBoundary', () => ({ QueryErrorBoundary: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../RouteLoadError', () => ({ NotFoundPage: () => <p>Not found</p>, RouteLoadError: ({ onRetry }: { onRetry: () => void }) => <button onClick={onRetry}>Try again</button> }));

const answer = (status: number, body: unknown) => ({ status, ok: status < 400, headers: new Headers({ 'content-type': 'application/json' }), json: async () => body });
const fetchMock = vi.fn();
const open = (state?: unknown) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } })}>
    <MemoryRouter initialEntries={[{ pathname: '/agencies/albania/best', state }]}><Routes><Route path="agencies/*" element={<AgencyRoute />} /></Routes></MemoryRouter>
  </QueryClientProvider>,
);

describe('opening an agency', () => {
  beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
  afterEach(() => vi.unstubAllGlobals());

  it('shows placeholders at once, then the agency with what was loaded, asked for once', async () => {
    let arrive: (value: unknown) => void = () => undefined;
    fetchMock.mockReturnValue(new Promise((resolve) => { arrive = resolve; }));
    open();
    expect(screen.getByRole('status')).toBeInTheDocument();
    arrive(answer(200, { agency: { name: 'Best' }, properties: [{}, {}] }));
    expect(await screen.findByText('Best 2 homes, fresh')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('/agencies/albania/best');
  });

  it('shows the agency a card passed along without waiting', async () => {
    open({ agency: { name: 'From a card' } });
    expect(await screen.findByText('From a card passed along')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says when there is no such agency', async () => {
    fetchMock.mockResolvedValue(answer(404, {}));
    open();
    expect(await screen.findByText('Not found')).toBeInTheDocument();
  });

  it('offers to try again when the server fails', async () => {
    fetchMock.mockResolvedValue(answer(500, {}));
    open();
    const again = await screen.findByRole('button', { name: 'Try again' });
    fetchMock.mockResolvedValue(answer(200, { agency: { name: 'Best' } }));
    fireEvent.click(again);
    await waitFor(() => expect(screen.getByText('Best 0 homes, fresh')).toBeInTheDocument());
  });
});
