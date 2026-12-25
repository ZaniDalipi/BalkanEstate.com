/** The link in an alert email: opens its saved search, after signing in when needed. */
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialFilters, type SavedSearch } from '@/types';

const search = (id: string, name: string): SavedSearch => ({
  id, name, filters: initialFilters, drawnBoundsJSON: null, createdAt: 1, lastAccessed: 1, seenPropertyIds: [],
});
const app = vi.hoisted(() => ({ dispatch: vi.fn(), state: {} as Record<string, unknown> }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ ...app, addSavedSearch: vi.fn() }) }));
vi.mock('../hooks/useSavedSearchResults', () => ({ useSavedSearchCounts: () => ({ counts: undefined, isLoading: false }) }));
vi.mock('../components/SavedSearchResults', () => ({ default: ({ search: { name } }: { search: SavedSearch }) => <p>map of {name}</p> }));
vi.mock('../components/SavedSearchAlerts', () => ({ default: () => null }));
vi.mock('@/components/shared/SavedSearchesHeroBanner', () => ({ default: () => null }));
vi.mock('@/components/shared/Footer', () => ({ default: () => null }));
vi.mock('@/components/FeaturedAgencies', () => ({ default: () => null }));
vi.mock('@/src/features/seller/components/AdvertisementBanner', () => ({ default: () => null }));
vi.mock('@/src/components/seo', () => ({ SEO: () => null }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: vi.fn() }) }));
vi.mock('@/src/shared/hooks/useNotification', () => ({ useNotification: () => ({ error: vi.fn(), warning: vi.fn(), success: vi.fn() }) }));

const { default: SavedSearchesPage } = await import('../components/SavedSearchesPage');

const page = (path: string) => (
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      {['/saved-searches', '/saved-searches/:searchId'].map((route) => <Route key={route} path={route} element={<SavedSearchesPage />} />)}
    </Routes>
  </MemoryRouter>
);
const signedOut = { isAuthenticated: false, currentUser: null, savedSearches: [], isLoadingUserData: false, isSessionExpiredModalOpen: false };
const signedIn = { ...signedOut, isAuthenticated: true, savedSearches: [search('s1', 'Coast'), search('s2', 'Hills')] };
const LOGIN = { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } };
const scrollIntoView = vi.fn();

describe('a link to a saved search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('opens that search, and only that one, and brings it into view', async () => {
    app.state = signedIn;
    render(page('/saved-searches/s2'));
    expect(screen.getByText('map of Hills')).toBeInTheDocument();
    expect(screen.queryByText('map of Coast')).toBeNull();
    expect(app.dispatch).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
  });

  it('asks a signed-out visitor to log in, then opens the search', () => {
    app.state = signedOut;
    const { rerender } = render(page('/saved-searches/s2'));
    expect(app.dispatch).toHaveBeenCalledExactlyOnceWith(LOGIN);
    expect(screen.queryByRole('alert')).toBeNull();

    app.state = { ...signedOut, isAuthenticated: true, isLoadingUserData: true };
    rerender(page('/saved-searches/s2'));
    expect(screen.getByTestId('saved-searches-skeleton')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();

    app.state = signedIn;
    rerender(page('/saved-searches/s2'));
    expect(screen.getByText('map of Hills')).toBeInTheDocument();
  });

  it('leaves an expired session to its own window, and does not ask after signing out', () => {
    app.state = { ...signedOut, isSessionExpiredModalOpen: true };
    render(page('/saved-searches/s2'));
    app.state = signedIn;
    const { rerender } = render(page('/saved-searches'));
    app.state = signedOut;
    rerender(page('/saved-searches'));
    expect(app.dispatch).not.toHaveBeenCalled();
  });

  it('says so when the search is not in this account, and still lists the others', () => {
    app.state = signedIn;
    render(page('/saved-searches/gone'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Coast')).toBeInTheDocument();
  });

  it('opens none of them without an id', () => {
    app.state = signedIn;
    render(page('/saved-searches'));
    expect(screen.queryByText(/map of/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
