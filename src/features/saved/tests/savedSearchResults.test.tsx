/** A saved search on its page: counted and listed by the server, and opened again as a link. */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { initialFilters, type SavedSearch } from '@/src/shared/types/models';

const { navigate, updateSavedSearchAccessTime } = vi.hoisted(() => ({
  navigate: vi.fn(),
  updateSavedSearchAccessTime: vi.fn(async () => {}),
}));
// Marking a search seen goes through the saved feature's API here, not AppContext.
const api = vi.hoisted(() => ({ getSavedSearchCounts: vi.fn(), getSavedSearchListings: vi.fn() }));
vi.mock('../data/savedApi', async (original) => ({ ...(await original<object>()), ...api, updateSavedSearchAccessTime }));
vi.mock('@/src/app/router/navigation', async (original) => ({ ...(await original<object>()), navigate }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: null }, dispatch: vi.fn() }),
}));
vi.mock('@/src/features/property-details', async (original) => ({
  ...(await original<object>()),
  PropertyCard: ({ property }: { property: { title: string } }) => <article>{property.title}</article>,
}));

vi.mock('../presentation/components/results/SavedSearchMap', () => ({ default: () => null }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: vi.fn() }) }));
vi.mock('@/src/shared/hooks/useNotification', () => ({ useNotification: () => ({ error: vi.fn(), warning: vi.fn(), success: vi.fn() }) }));

const { default: SavedSearchAccordion } = await import('../presentation/components/SavedSearchAccordion');
const { useSavedSearchCounts } = await import('../presentation/hooks/useSavedSearchResults');

const search: SavedSearch = {
  id: 's1', name: 'Coast', filters: { ...initialFilters, beds: 5, hasPool: true }, drawnBoundsJSON: null,
  createdAt: 1, lastAccessed: 1, seenPropertyIds: [],
};
const IDS = ['s1'];
const Page = () => {
  const { counts, isLoading } = useSavedSearchCounts(IDS);
  return <SavedSearchAccordion search={search} counts={counts?.get('s1')} isCounting={isLoading} />;
};
const open = () => {
  render(<QueryClientProvider client={createTestQueryClient()}><Page /></QueryClientProvider>);
  return () => fireEvent.click(screen.getByText('Coast'));
};

describe('a saved search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    api.getSavedSearchCounts.mockResolvedValue([{ id: 's1', total: 42, fresh: 3 }]);
    api.getSavedSearchListings.mockResolvedValue({ properties: [{ id: 'p1', title: 'Villa Mira' }], total: 42 });
  });

  it('shows a placeholder, never a zero, until it is counted', async () => {
    open();
    expect(screen.getByTestId('count-loading')).toBeTruthy();
    expect(screen.queryByText('0')).toBeNull();
    expect(await screen.findByText('42')).toBeTruthy();
    expect(api.getSavedSearchListings).not.toHaveBeenCalled();
  });

  it('lists what the server finds, marks it seen and counts again', async () => {
    const toggle = open();
    await screen.findByText('42');
    toggle();
    expect(await screen.findByText('Villa Mira')).toBeTruthy();
    expect(updateSavedSearchAccessTime).toHaveBeenCalledExactlyOnceWith('s1', ['p1']);
    await waitFor(() => expect(api.getSavedSearchCounts).toHaveBeenCalledTimes(2));
  });

  it('opens on the search page with every filter in the link', async () => {
    const toggle = open();
    toggle();
    fireEvent.click(await screen.findByRole('button', { name: /openSearch|Open this search/ }));
    expect(navigate).toHaveBeenCalledWith('/search?beds=5&hasPool=true');
  });

  it('says so when the listings cannot be loaded, and tries again', async () => {
    api.getSavedSearchListings.mockRejectedValueOnce(new Error('down')).mockRejectedValueOnce(new Error('down'));
    const toggle = open();
    toggle();
    expect(await screen.findByRole('alert', {}, { timeout: 5000 })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /tryAgain|Try again/ }));
    expect(await screen.findByText('Villa Mira')).toBeTruthy();
    expect(updateSavedSearchAccessTime).toHaveBeenCalledTimes(1);
  });
});
