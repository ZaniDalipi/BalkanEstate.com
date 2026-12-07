import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NearbyEventDialog from './NearbyEventDialog';
import { useNearbyEventStore } from './nearbyStore';

vi.mock('react-i18next', async () => (await import('../components/testI18n')).englishDefaults());

const h = vi.hoisted(() => ({
  location: { status: 'ready', position: { lat: 42.28456, lng: 18.84123 }, accuracyMeters: 50 } as Record<string, unknown>,
  view: { view: 'home', params: {} } as Record<string, unknown>,
  nearby: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock('@/src/features/business-directory/hooks/useVisitorLocation', () => ({ useVisitorLocation: () => ({ location: h.location, locate: vi.fn() }) }));
vi.mock('@/src/app/router/useRouteView', () => ({ useRouteView: () => h.view }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: (...a: unknown[]) => h.navigate(...a) }));
vi.mock('../api/eventFeedApi', () => ({ fetchNearbyEvents: (...a: unknown[]) => h.nearby(...a) }));

const soon = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const listing = {
  id: 'kotor1', title: 'Stone house in Kotor', city: 'Kotor', country: 'Montenegro', imageUrl: '',
  nextOpenHouse: { startsAt: soon(26), endsAt: soon(28) }, distanceKm: 17.3,
};

const renderDialog = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <NearbyEventDialog />
  </QueryClientProvider>,
);

beforeEach(() => {
  useNearbyEventStore.setState({ seen: [], hiddenThisVisit: false });
  h.view = { view: 'home', params: {} };
  h.location = { status: 'ready', position: { lat: 42.28456, lng: 18.84123 }, accuracyMeters: 50 };
  h.nearby.mockReset();
  h.navigate.mockReset();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => vi.useRealTimers());

/** Let the query answer, then the dialog's opening delay pass. */
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
  }
};

describe('NearbyEventDialog', () => {
  it('tells a visitor about an open house near them, with a rounded position, once', async () => {
    h.nearby.mockResolvedValue([listing]);
    renderDialog();
    await settle();
    expect(h.nearby).toHaveBeenCalledWith({ lat: 42.28, lng: 18.84 });
    const dialog = screen.getByRole('dialog', { name: 'Stone house in Kotor' });
    expect(dialog).toHaveTextContent('Open house near you');
    expect(dialog).toHaveTextContent('17.3 km from you');

    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    // The exit animation runs on real time.
    vi.useRealTimers();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useNearbyEventStore.getState().hiddenThisVisit).toBe(true);
    expect(useNearbyEventStore.getState().seen).toEqual([`kotor1:openHouse:${listing.nextOpenHouse.startsAt}`]);
  });

  it('opens the home from the dialog', async () => {
    h.nearby.mockResolvedValue([{ ...listing, nextOpenHouse: undefined, auction: { startsAt: soon(50), mode: 'in_person' } }]);
    renderDialog();
    await settle();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Auction near you');
    fireEvent.click(screen.getByRole('button', { name: 'See the home' }));
    expect(h.navigate).toHaveBeenCalledWith('/property/kotor1', expect.objectContaining({ state: expect.anything() }));
  });

  it('asks nothing and shows nothing without a location the visitor already shared', async () => {
    h.location = { status: 'idle' };
    renderDialog();
    await settle();
    expect(h.nearby).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('stays quiet on a listing page and in forms', async () => {
    h.nearby.mockResolvedValue([listing]);
    h.view = { view: 'search', detail: 'property', params: { propertyId: 'x' } };
    renderDialog();
    await settle();
    expect(h.nearby).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
