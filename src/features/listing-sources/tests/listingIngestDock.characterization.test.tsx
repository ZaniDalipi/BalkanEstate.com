/**
 * Characterization (P3-B7a): the floating ingest dock — its card per sync
 * session, phases, auto-dismiss and the expanded progress window. Pinned on
 * the old code before the split.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const fake = vi.hoisted(() => {
  const handlers = new Set<(event: unknown) => void>();
  return {
    handlers,
    socket: {
      on: (_: string, h: (event: unknown) => void) => { handlers.add(h); },
      off: (_: string, h: (event: unknown) => void) => { handlers.delete(h); },
    },
  };
});
const emit = (over: Record<string, unknown>) => act(() => {
  fake.handlers.forEach((h) => h({
    sourceId: 'src-1', fetched: 5, processed: 0, imported: 0, updated: 0, failed: 0, deferred: 0,
    timestamp: '2026-01-01T00:00:00.000Z', ...over,
  }));
});

vi.mock('@/src/infrastructure/realtime/useSocket', () => ({ useSocket: () => fake.socket }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn() }));
vi.mock('@/src/features/listing-sources/data/listingSourceApi', () => ({
  startMyListingSourcePreview: vi.fn(),
  getMyListingSourcePreviewJob: vi.fn(),
  confirmMyListingSourceImport: vi.fn(),
  getMyListingSourceImportJob: vi.fn(),
}));

import ListingIngestDock from '@/src/features/listing-sources/presentation/components/ListingIngestDock';
import {
  ListingIngestProgressProvider,
  useListingIngestProgressContext,
} from '@/src/features/listing-sources/presentation/context/ListingIngestProgressContext';

const Controls: React.FC = () => {
  const { registerSync, failSession } = useListingIngestProgressContext();
  return (
    <>
      <button onClick={() => registerSync('src-1', 'Agency feed')}>register</button>
      <button onClick={() => failSession('src-1', 'Feed unreachable')}>fail</button>
    </>
  );
};

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ListingIngestProgressProvider><Controls /><ListingIngestDock /></ListingIngestProgressProvider>
    </QueryClientProvider>,
  );
};
const click = (name: string) => act(() => { fireEvent.click(screen.getByText(name)); });

describe('ListingIngestDock', () => {
  beforeEach(() => fake.handlers.clear());
  afterEach(() => vi.useRealTimers());

  it('renders nothing without activity', () => {
    setup();
    expect(screen.queryByText('Agency feed')).toBeNull();
    expect(document.querySelector('[aria-live="polite"]')).toBeNull();
  });

  it('shows a card that discovers, then syncs with a percentage and counts', () => {
    setup();
    click('register');
    expect(screen.getByText('Agency feed')).toBeInTheDocument();
    expect(screen.getByText('listingFeeds:dockDiscovering')).toBeInTheDocument();

    emit({ processed: 2, imported: 1, failed: 1 });
    expect(screen.getByText('listingFeeds:dockSyncing')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
    expect(screen.getByText('✕1')).toBeInTheDocument();
  });

  it('shows a failure with nothing imported as an error with its reason', () => {
    setup();
    click('register');
    click('fail');
    expect(screen.getByText('listingFeeds:dockFailed')).toBeInTheDocument();
    expect(screen.getByText('Feed unreachable')).toBeInTheDocument();
  });

  it('dismisses a finished card after 15 seconds, or at once by the close button', () => {
    vi.useFakeTimers();
    setup();
    click('register');
    emit({ processed: 5, imported: 5, done: true });
    expect(screen.getByText('listingFeeds:dockDone')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(14_999); });
    expect(screen.getByText('Agency feed')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.queryByText('Agency feed')).toBeNull();

    click('register');
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'listingFeeds:dockDismiss' })); });
    expect(screen.queryByText('Agency feed')).toBeNull();
  });

  it('opens the progress window from the card; minimizing keeps the card, closing a finished one removes it', () => {
    setup();
    click('register');
    emit({ processed: 2, imported: 2 });
    act(() => { fireEvent.click(screen.getByText('Agency feed')); });
    expect(screen.getByText('listingFeeds:minimizeAndUseApp')).toBeInTheDocument();
    act(() => { fireEvent.click(screen.getByText('listingFeeds:minimizeAndUseApp')); });
    expect(screen.queryByText('listingFeeds:minimizeAndUseApp')).toBeNull();
    expect(screen.getByText('Agency feed')).toBeInTheDocument();

    emit({ processed: 5, imported: 5, done: true });
    act(() => { fireEvent.click(screen.getByText('Agency feed')); });
    act(() => { fireEvent.click(screen.getByText('common:close')); });
    expect(screen.queryByText('Agency feed')).toBeNull();
  });
});
