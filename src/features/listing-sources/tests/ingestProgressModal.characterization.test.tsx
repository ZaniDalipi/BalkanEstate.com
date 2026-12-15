/**
 * Characterization (P3-B7a): the progress window listens to
 * `listing:ingestProgress` itself while open, and prefers what it heard over
 * the context session. Pinned on the old code before the socket client changes.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';

const fake = vi.hoisted(() => {
  const handlers = new Map<string, Set<(event: unknown) => void>>();
  return {
    handlers,
    // socketService.onListingIngestProgress, recorded under the event name.
    subscribe: (h: (event: unknown) => void) => {
      const name = 'listing:ingestProgress';
      if (!handlers.has(name)) handlers.set(name, new Set());
      handlers.get(name)!.add(h);
      return () => { handlers.get(name)?.delete(h); };
    },
  };
});
const emit = (event: Record<string, unknown>) =>
  act(() => { fake.handlers.get('listing:ingestProgress')?.forEach((h) => h(event)); });
const listeners = () => fake.handlers.get('listing:ingestProgress')?.size ?? 0;

vi.mock('@/src/infrastructure/realtime/socketService', () => ({ socketService: { onListingIngestProgress: fake.subscribe } }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn() }));

import ListingIngestProgressModal from '@/src/features/listing-sources/presentation/components/ListingIngestProgressModal';
import type { SyncSession } from '@/src/features/listing-sources/presentation/context/ListingIngestProgressContext';
import type { ListingSource } from '@/src/features/listing-sources/data/listingSourceApi';

const source = { id: 'src-1', name: 'Agency feed', baseUrl: 'https://www.agency.example/feed' } as unknown as ListingSource;
const ev = (over: Record<string, unknown> = {}) => ({
  sourceId: 'src-1', fetched: 4, processed: 0, imported: 0, updated: 0, failed: 0, deferred: 0,
  timestamp: '2026-01-01T00:00:00.000Z', ...over,
});
const session: SyncSession = {
  sourceId: 'src-1', sourceName: 'Agency feed', startedAt: 0, isDone: false, notified: false,
  current: ev({ processed: 1, imported: 1 }) as SyncSession['current'],
  recentItems: [{ id: 's1', title: 'From session', status: 'imported' }],
};

const view = (isOpen: boolean, s: SyncSession | undefined = session) => (
  <ListingIngestProgressModal source={source} isOpen={isOpen} isRunning session={s} onClose={vi.fn()} onMinimize={vi.fn()} />
);

describe('progress window socket listener', () => {
  beforeEach(() => fake.handlers.clear());

  it('listens only while open', () => {
    const { rerender, unmount } = render(view(false));
    expect(listeners()).toBe(0);
    rerender(view(true));
    expect(listeners()).toBe(1);
    rerender(view(false));
    expect(listeners()).toBe(0);
    rerender(view(true));
    unmount();
    expect(listeners()).toBe(0);
  });

  it('shows the session until its own events arrive, then those', () => {
    render(view(true));
    expect(screen.getByText('From session')).toBeInTheDocument();
    expect(screen.getByText('agency.example')).toBeInTheDocument();

    emit(ev({ processed: 1, imported: 1, currentItem: { id: 'd1', title: 'Villa one' } }));
    emit(ev({ processed: 2, imported: 1, failed: 1, currentItem: { id: 'd2', title: 'Flat two' } }));
    expect(screen.queryByText('From session')).toBeNull();
    expect(screen.getByText('Villa one')).toBeInTheDocument();
    // The newest title also shows in the crawl hero.
    expect(screen.getAllByText('Flat two')).toHaveLength(2);
    expect(screen.getAllByText('statFailed').length).toBeGreaterThan(1);
  });

  it('ignores other sources', () => {
    render(view(true));
    emit(ev({ sourceId: 'other', processed: 1, imported: 1, currentItem: { id: 'x', title: 'Not ours' } }));
    expect(screen.queryByText('Not ours')).toBeNull();
    expect(screen.getByText('From session')).toBeInTheDocument();
  });

  it('a done event finishes the window even while the session still runs', () => {
    render(view(true));
    expect(screen.getByText('phaseSyncing')).toBeInTheDocument();
    emit(ev({ processed: 4, imported: 4, done: true }));
    expect(screen.getByText('phaseFinished')).toBeInTheDocument();
  });

  it('forgets what it heard when closed', () => {
    const { rerender } = render(view(true));
    emit(ev({ processed: 1, imported: 1, currentItem: { id: 'd1', title: 'Villa one' } }));
    rerender(view(false));
    rerender(view(true));
    expect(screen.queryByText('Villa one')).toBeNull();
    expect(screen.getByText('From session')).toBeInTheDocument();
  });
});
