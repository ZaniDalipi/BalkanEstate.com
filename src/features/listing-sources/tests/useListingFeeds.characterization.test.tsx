/**
 * Characterization (P3-B7a): what the feeds list hook asks the server and how
 * its rows, selection and errors change. Pinned on the old code before the move.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/src/infrastructure/realtime/useSocket', () => ({ useSocket: () => null }));

const api = vi.hoisted(() => ({
  list: vi.fn(), del: vi.fn(), bulkDel: vi.fn(), run: vi.fn(), update: vi.fn(), clear: vi.fn(),
  startPreview: vi.fn(),
}));
vi.mock('@/src/features/listing-sources/data/listingSourceApi', () => ({
  listMyListingSources: (...a: unknown[]) => api.list(...a),
  deleteMyListingSource: (...a: unknown[]) => api.del(...a),
  bulkDeleteMyListingSources: (...a: unknown[]) => api.bulkDel(...a),
  runMyListingSource: (...a: unknown[]) => api.run(...a),
  updateMyListingSource: (...a: unknown[]) => api.update(...a),
  clearMyListingSourceImports: (...a: unknown[]) => api.clear(...a),
  startMyListingSourcePreview: (...a: unknown[]) => api.startPreview(...a),
  getMyListingSourcePreviewJob: vi.fn(),
  confirmMyListingSourceImport: vi.fn(),
  getMyListingSourceImportJob: vi.fn(),
}));

import { useListingFeeds } from '@/src/features/listing-sources/presentation/hooks/useListingFeeds';
import { ListingIngestProgressProvider } from '@/src/features/listing-sources/presentation/context/ListingIngestProgressContext';
import type { ListingSource } from '@/src/features/listing-sources/data/listingSourceApi';

const feed = (id: string, over: Partial<ListingSource> = {}) =>
  ({ id, name: `Feed ${id}`, enabled: true, baseUrl: `https://${id}.example/feed`, ...over }) as ListingSource;
const stats = { sourceSlug: 's', fetched: 2, imported: 2, updated: 0, failed: 0, deferred: 0, errors: [], durationMs: 5 };

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>
    <ListingIngestProgressProvider>{children}</ListingIngestProgressProvider>
  </QueryClientProvider>
);

const mount = async () => {
  const hook = renderHook(() => useListingFeeds(), { wrapper });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
};

describe('useListingFeeds', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    api.list.mockResolvedValue([feed('a'), feed('b'), feed('c')]);
  });

  it('loads the feeds on mount, or shows the reason it could not', async () => {
    const { result } = await mount();
    expect(api.list).toHaveBeenCalledTimes(1);
    expect(result.current.sources.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(result.current.error).toBeNull();

    api.list.mockRejectedValueOnce(new Error('offline'));
    await act(() => result.current.refresh());
    expect(result.current.error).toBe('offline');
    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });

  it('deletes a feed and drops it from the list and the selection', async () => {
    api.del.mockResolvedValue(undefined);
    const { result } = await mount();
    act(() => result.current.toggleSelected('b'));
    expect(result.current.isSomeSelected).toBe(true);
    await act(() => result.current.deleteFeed('b'));
    expect(api.del).toHaveBeenCalledWith('b');
    expect(result.current.sources.map((s) => s.id)).toEqual(['a', 'c']);
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.deletingIds.size).toBe(0);
  });

  it('keeps the feed and shows the reason when deleting fails', async () => {
    api.del.mockRejectedValue(new Error('nope'));
    const { result } = await mount();
    await act(() => result.current.deleteFeed('a'));
    expect(result.current.sources).toHaveLength(3);
    expect(result.current.error).toBe('nope');
  });

  it('selects all, then bulk-deletes the selection in one request', async () => {
    api.bulkDel.mockResolvedValue(undefined);
    const { result } = await mount();
    act(() => result.current.selectAll());
    expect(result.current.isAllSelected).toBe(true);
    act(() => result.current.toggleSelected('c'));
    await act(() => result.current.bulkDeleteSelected());
    expect(api.bulkDel).toHaveBeenCalledWith(['a', 'b']);
    expect(result.current.sources.map((s) => s.id)).toEqual(['c']);
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.bulkDeleting).toBe(false);
  });

  it('toggles a feed on or off with the server copy', async () => {
    api.update.mockResolvedValue(feed('a', { enabled: false, name: 'Server copy' }));
    const { result } = await mount();
    await act(() => result.current.toggleEnabled(result.current.sources[0]));
    expect(api.update).toHaveBeenCalledWith('a', { enabled: false });
    expect(result.current.sources[0].name).toBe('Server copy');
  });

  it('clears imports and forgets the last run of that feed', async () => {
    api.run.mockResolvedValue(stats);
    api.clear.mockResolvedValue({ source: feed('a', { name: 'Cleared' }) });
    const { result } = await mount();
    act(() => result.current.runFeed('a'));
    await waitFor(() => expect(result.current.lastRun.a).toEqual(stats));
    await act(() => result.current.clearImports('a'));
    expect(api.clear).toHaveBeenCalledWith('a');
    expect(result.current.lastRun.a).toBeUndefined();
    expect(result.current.sources[0].name).toBe('Cleared');
  });

  it('runs a feed directly: running until the response, then the list is re-read', async () => {
    let finish: (v: typeof stats) => void = () => undefined;
    api.run.mockReturnValue(new Promise((r) => { finish = r; }));
    const { result } = await mount();
    act(() => result.current.runFeed('b'));
    expect(api.run).toHaveBeenCalledWith('b');
    expect(result.current.runningIds.has('b')).toBe(true);
    await act(async () => { finish(stats); });
    await waitFor(() => expect(result.current.runningIds.has('b')).toBe(false));
    expect(api.list.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('shows a failed direct run and ends its session', async () => {
    api.run.mockRejectedValue(new Error('feed down'));
    const { result } = await mount();
    act(() => result.current.runFeed('a'));
    await waitFor(() => expect(result.current.error).toBe('feed down'));
    expect(result.current.runningIds.has('a')).toBe(false);
  });

  it('ignores actions on unknown feeds and adds or replaces a saved feed', async () => {
    const { result } = await mount();
    act(() => result.current.runFeed('zzz'));
    act(() => result.current.previewFeed('zzz'));
    expect(api.run).not.toHaveBeenCalled();
    expect(api.startPreview).not.toHaveBeenCalled();
    act(() => result.current.upsertFeed(feed('d')));
    act(() => result.current.upsertFeed(feed('a', { name: 'Renamed' })));
    expect(result.current.sources.map((s) => `${s.id}:${s.name}`)).toEqual(['d:Feed d', 'a:Renamed', 'b:Feed b', 'c:Feed c']);
  });
});
