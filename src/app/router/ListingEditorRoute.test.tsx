/**
 * Editing a listing starts from the full listing the API returns, never from
 * the card's search-list copy (which has no auction venue, link or terms).
 */
import { beforeEach, describe, it, expect, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const full = { id: 'p1', sellerId: 'masked', isMine: true, title: 'Full', auction: { startsAt: '2026-12-12T11:00:00.000Z', mode: 'in_person', location: 'Notary office, Skopje' } };
const getProperty = vi.fn(async (_id: string) => full);
vi.mock('@/src/features/properties/api', () => ({
  getProperty: (id: string) => getProperty(id),
  propertyKeys: { detail: (id: string) => ['properties', 'detail', id] },
}));
vi.mock('@/src/features/seller/components/SellerDashboard', () => ({
  __esModule: true,
  default: ({ propertyToEdit }: { propertyToEdit?: { auction?: { location?: string } } }) => (
    <p>editing: {propertyToEdit?.auction?.location ?? 'no venue'}</p>
  ),
}));
vi.mock('@sentry/react', () => {
  const passthrough = ({ children }: { children?: React.ReactNode }) => children;
  return {
    ErrorBoundary: passthrough, withProfiler: <T,>(c: T) => c, withErrorBoundary: <T,>(c: T) => c,
    captureException: vi.fn(), captureMessage: vi.fn(), init: vi.fn(), setUser: vi.fn(),
    withScope: vi.fn(), addBreadcrumb: vi.fn(), browserTracingIntegration: vi.fn(), replayIntegration: vi.fn(),
  };
});
const app: { state: { currentUser: { id: string } | null }; dispatch: ReturnType<typeof vi.fn> } = { state: { currentUser: { id: 'ana' } }, dispatch: vi.fn() };
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string, fallback?: string) => fallback ?? key }),
}));

const { ListingEditorRoute } = await import('./routeElements');

describe('ListingEditorRoute (edit)', () => {
  beforeEach(() => { app.state = { currentUser: { id: 'ana' } }; app.dispatch.mockReset(); });
  it('loads the full listing even when a card passed its list copy along', async () => {
    const listCopy = { id: 'p1', title: 'List copy', auction: { startsAt: full.auction.startsAt, mode: 'in_person' } };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[{ pathname: '/edit-listing/p1', state: { property: listCopy } }]}>
          <Routes>
            <Route path="/edit-listing/:propertyId" element={<React.Suspense fallback={null}><ListingEditorRoute kind="edit" /></React.Suspense>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(await screen.findByText('editing: Notary office, Skopje')).toBeInTheDocument();
    expect(getProperty).toHaveBeenCalledWith('p1');
    expect(screen.queryByText('editing: no venue')).not.toBeInTheDocument();
  });

  it('keeps editing the listing it opened when the cached copy is refreshed after a save', async () => {
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/edit-listing/p1']}>
          <Routes>
            <Route path="/edit-listing/:propertyId" element={<React.Suspense fallback={null}><ListingEditorRoute kind="edit" /></React.Suspense>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(await screen.findByText('editing: Notary office, Skopje')).toBeInTheDocument();
    // Saving refreshes the listing in the cache; the form (and its success
    // screen) must not be handed the new copy and reset to the editor.
    await act(async () => {
      client.setQueryData(['properties', 'detail', 'p1', 'ana'], { ...full, auction: { ...full.auction, location: 'Saved venue' } });
      await new Promise((resolve) => setTimeout(resolve, 20)); // let the query notify its observers
    });
    expect(screen.getByText('editing: Notary office, Skopje')).toBeInTheDocument();
    expect(screen.queryByText('editing: Saved venue')).not.toBeInTheDocument();
  });

  const open = () => render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/edit-listing/p1']}>
        <Routes>
          <Route path="/edit-listing/:propertyId" element={<React.Suspense fallback={null}><ListingEditorRoute kind="edit" /></React.Suspense>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

  it('does not open somebody else\'s listing', async () => {
    app.state = { currentUser: { id: 'ben' } };
    getProperty.mockResolvedValueOnce({ ...full, isMine: false });
    open();
    expect((await screen.findByRole('alert')).textContent).toContain('edit this listing');
    expect(screen.getByRole('button', { name: 'My listings' })).toBeInTheDocument();
    expect(screen.queryByText(/^editing:/)).not.toBeInTheDocument();
  });

  it('asks a signed-out visitor to log in, and opens for the owner after that', async () => {
    const client = new QueryClient();
    const page = () => (
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/edit-listing/p1']}>
          <Routes>
            <Route path="/edit-listing/:propertyId" element={<React.Suspense fallback={null}><ListingEditorRoute kind="edit" /></React.Suspense>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    app.state = { currentUser: null };
    getProperty.mockResolvedValueOnce({ ...full, isMine: false });
    const view = render(page());
    fireEvent.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });

    app.state = { currentUser: { id: 'ana' } };
    view.rerender(page());
    expect(await screen.findByText('editing: Notary office, Skopje')).toBeInTheDocument();

    // The session runs out while typing: the form stays
    app.state = { currentUser: null };
    getProperty.mockResolvedValueOnce({ ...full, isMine: false });
    view.rerender(page());
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
    expect(screen.getByText('editing: Notary office, Skopje')).toBeInTheDocument();
  });
});
