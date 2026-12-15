/**
 * Characterization (P3-B7a): how the ingest-progress context and the progress
 * window read `listing:ingestProgress` socket events. Pinned on the old code
 * before the socket client changes.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

type Handler = (event: unknown) => void;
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
  act(() => { fake.handlers.get('listing:ingestProgress')?.forEach((h: Handler) => h(event)); });
const listeners = () => fake.handlers.get('listing:ingestProgress')?.size ?? 0;

vi.mock('@/src/infrastructure/realtime/socketService', () => ({ socketService: { onListingIngestProgress: fake.subscribe } }));
vi.mock('@/src/features/listing-sources/data/listingSourceApi', () => ({
  startMyListingSourcePreview: vi.fn(),
  getMyListingSourcePreviewJob: vi.fn(),
  confirmMyListingSourceImport: vi.fn(),
  getMyListingSourceImportJob: vi.fn(),
}));

import {
  ListingIngestProgressProvider,
  useListingIngestProgressContext,
} from '@/src/features/listing-sources/presentation/context/ListingIngestProgressContext';

const ev = (over: Record<string, unknown> = {}) => ({
  sourceId: 'src-1', fetched: 5, processed: 0, imported: 0, updated: 0, failed: 0, deferred: 0,
  timestamp: '2026-01-01T00:00:00.000Z', ...over,
});

const Probe: React.FC = () => {
  const { sessions, registerSync } = useListingIngestProgressContext();
  const s = sessions.get('src-1');
  return (
    <div>
      <button onClick={() => registerSync('src-1', 'Agency')}>register</button>
      <p data-testid="has">{String(sessions.has('src-2'))}</p>
      {s && (
        <>
          <p data-testid="current">{s.current ? `${s.current.processed}/${s.current.fetched} msg ${s.current.message ?? ''}` : 'none'}</p>
          <p data-testid="items">{s.recentItems.map((i) => `${i.id}:${i.status}`).join(',')}</p>
          <p data-testid="count">{s.recentItems.length}</p>
          <p data-testid="first">{s.recentItems[0]?.id ?? ''}</p>
          <p data-testid="done">{String(s.isDone)}</p>
        </>
      )}
    </div>
  );
};

const renderProbe = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ListingIngestProgressProvider><Probe /></ListingIngestProgressProvider>
    </QueryClientProvider>,
  );
};

describe('ingest progress over the socket', () => {
  beforeEach(() => fake.handlers.clear());

  it('subscribes on mount and unsubscribes on unmount', () => {
    const { unmount } = renderProbe();
    expect(listeners()).toBe(1);
    unmount();
    expect(listeners()).toBe(0);
  });

  it('ignores events for sources that were not registered', () => {
    renderProbe();
    emit(ev({ sourceId: 'src-2', processed: 1, imported: 1, currentItem: { id: 'x' } }));
    expect(screen.getByTestId('has').textContent).toBe('false');
    expect(screen.queryByTestId('current')).toBeNull();
  });

  it('derives each item status from the counter that grew (imported > updated > deferred > failed)', () => {
    renderProbe();
    act(() => screen.getByText('register').click());
    expect(screen.getByTestId('current').textContent).toBe('none');

    emit(ev({ processed: 1, imported: 1, currentItem: { id: 'a' } }));
    emit(ev({ processed: 2, imported: 1, updated: 1, currentItem: { id: 'b' } }));
    emit(ev({ processed: 3, imported: 1, updated: 1, deferred: 1, currentItem: { id: 'c' } }));
    emit(ev({ processed: 4, imported: 1, updated: 1, deferred: 1, failed: 1, currentItem: { id: 'd' } }));
    // Two counters grew at once: imported wins.
    emit(ev({ processed: 6, imported: 2, updated: 2, deferred: 1, failed: 1, currentItem: { id: 'e' } }));

    expect(screen.getByTestId('items').textContent).toBe('a:imported,b:updated,c:deferred,d:failed,e:imported');
    expect(screen.getByTestId('current').textContent).toBe('6/5 msg ');
  });

  it('adds no item without a currentItem or without a counter change, but keeps the latest counts', () => {
    renderProbe();
    act(() => screen.getByText('register').click());
    emit(ev({ processed: 1, imported: 1 }));
    emit(ev({ processed: 1, imported: 1, currentItem: { id: 'same' } }));
    expect(screen.getByTestId('count').textContent).toBe('0');
    expect(screen.getByTestId('current').textContent).toBe('1/5 msg ');
  });

  it('keeps only the newest 100 items', () => {
    renderProbe();
    act(() => screen.getByText('register').click());
    for (let n = 1; n <= 105; n += 1) emit(ev({ processed: n, imported: n, currentItem: { id: `i${n}` } }));
    expect(screen.getByTestId('count').textContent).toBe('100');
    expect(screen.getByTestId('first').textContent).toBe('i6');
  });

  it('finishes the session on a done event and stays done', () => {
    renderProbe();
    act(() => screen.getByText('register').click());
    emit(ev({ processed: 5, imported: 5, done: true, message: 'ok' }));
    expect(screen.getByTestId('done').textContent).toBe('true');
    emit(ev({ processed: 5, imported: 5 }));
    expect(screen.getByTestId('done').textContent).toBe('true');
  });
});
