/**
 * A fetch or import that is cut off (server restart, error) continues where
 * it stopped: listing pages already read are kept and reused, and approved
 * listings stay queued until each one is imported.
 */

import ListingSource from '../../modules/property-feeds/infrastructure/models/ListingSource';
import { cachedPage } from '../../modules/property-feeds/infrastructure/adapters/cachedPage';
import { beginFetch } from '../../modules/property-feeds/infrastructure/feedResume/fetchCheckpoint';
import { pageCacheFor } from '../../modules/property-feeds/infrastructure/feedResume/pageCache';
import {
  dequeueImport, enqueueImport, loadImportQueue, queuedImportCounts,
} from '../../modules/property-feeds/infrastructure/feedResume/importQueue';
import { resumeStateOf } from '../../modules/property-feeds/domain/resumeState';
import type { PageCache } from '../../modules/property-feeds/infrastructure/adapters/types';

const memoryCache = (): PageCache & { pages: Map<string, string> } => {
  const pages = new Map<string, string>();
  return { pages, get: async (u) => pages.get(u), put: async (u, h) => { pages.set(u, h); } };
};

const makeSource = (slug: string) =>
  ListingSource.create({ name: slug, slug, baseUrl: `https://${slug}.example`, adapterType: 'htmlScrape' });

describe('cachedPage', () => {
  it('reads a page once and reuses it from the cache', async () => {
    const cache = memoryCache();
    const fetchHtml = jest.fn(async () => '<html>listing</html>');
    expect(await cachedPage('https://a/1', fetchHtml, cache)).toBe('<html>listing</html>');
    expect(await cachedPage('https://a/1', fetchHtml, cache)).toBe('<html>listing</html>');
    expect(fetchHtml).toHaveBeenCalledTimes(1);
  });

  it('does not keep a bot check or an empty page, so they are tried again', async () => {
    const cache = memoryCache();
    await cachedPage('https://a/empty', async () => '', cache);
    await cachedPage('https://a/bot', async () => '<html><title>Just a moment...</title><body>Checking your browser</body></html>', cache);
    expect(cache.pages.has('https://a/empty')).toBe(false);
    expect(cache.pages.has('https://a/bot')).toBe(false);
  });
});

describe('fetch checkpoint', () => {
  it('continues a cut-off fetch with the pages it read, and starts fresh after a finished one', async () => {
    const source = await makeSource('resume-fetch');

    const first = await beginFetch(source, { limit: 100, newOnly: true });
    expect(first.resumed).toBe(false);
    await first.pageCache.put('https://resume-fetch.example/l/1', '<html>one</html>');
    await first.progress(872, 1);
    // …the server restarts here: finish() is never called.

    const stored = await ListingSource.findById(source._id).lean();
    expect(stored?.lastFetch).toMatchObject({ status: 'running', limit: 100, newOnly: true, found: 872, read: 1 });

    const second = await beginFetch((await ListingSource.findById(source._id))!, { limit: 100, newOnly: true });
    expect(second.resumed).toBe(true);
    expect(await second.pageCache.get('https://resume-fetch.example/l/1')).toBe('<html>one</html>');
    await second.finish({ ok: true });

    const third = await beginFetch((await ListingSource.findById(source._id))!, {});
    expect(third.resumed).toBe(false);
    expect(await pageCacheFor(source._id).get('https://resume-fetch.example/l/1')).toBeUndefined();
  });

  it('records why a fetch failed, and continues it next time', async () => {
    const source = await makeSource('resume-failed');
    const cp = await beginFetch(source, {});
    await cp.finish({ ok: false, error: 'site timed out' });
    const after = await ListingSource.findById(source._id);
    expect(after?.lastFetch).toMatchObject({ status: 'failed', error: 'site timed out' });
    expect((await beginFetch(after!, {})).resumed).toBe(true);
  });
});

describe('import queue', () => {
  it('keeps approved listings, in order, until each is imported', async () => {
    const source = await makeSource('resume-import');
    const raw = (id: string) => ({ id, url: `https://x/${id}`, raw: { title: id, detailHtml: '<html/>' } });

    await enqueueImport(source._id, [raw('a'), raw('b'), raw('c')]);
    await dequeueImport(source._id, 'a');
    await enqueueImport(source._id, [raw('d')]);

    const left = await loadImportQueue(source._id);
    expect(left.map((r) => r.id)).toEqual(['b', 'c', 'd']);
    expect(left[0].raw).toEqual({ title: 'b', detailHtml: '<html/>' });
    expect((await queuedImportCounts([source._id])).get(String(source._id))).toBe(3);
  });
});

describe('resumeStateOf', () => {
  const last = { status: 'running' as const, found: 872, read: 340, limit: 100, newOnly: true, startedAt: new Date(), updatedAt: new Date() };

  it('a fetch still marked running with no job on the server was cut off', () => {
    expect(resumeStateOf(last, { fetching: false, importing: false }, 0).fetch)
      .toEqual({ status: 'interrupted', found: 872, read: 340, limit: 100, newOnly: true });
    expect(resumeStateOf(last, { fetching: true, importing: false }, 0).fetch?.status).toBe('running');
  });

  it('offers nothing after a finished fetch, and queued listings only when no import runs', () => {
    expect(resumeStateOf({ ...last, status: 'done' }, { fetching: false, importing: false }, 0)).toEqual({ importQueued: 0 });
    expect(resumeStateOf(undefined, { fetching: false, importing: false }, 60).importQueued).toBe(60);
    expect(resumeStateOf(undefined, { fetching: false, importing: true }, 60).importQueued).toBe(0);
  });

  it('continues a whole-feed fetch saved under the old 2000/5000 cap as the whole feed', () => {
    const old = { ...last, limit: 2000, newOnly: undefined };
    expect(resumeStateOf(old, { fetching: false, importing: false }, 0).fetch)
      .toEqual({ status: 'interrupted', found: 872, read: 340 });
    expect(resumeStateOf({ ...old, limit: 5000 }, { fetching: false, importing: false }, 0).fetch?.limit).toBeUndefined();
  });
});
