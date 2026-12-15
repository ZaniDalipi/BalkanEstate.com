import { describe, it, expect } from 'vitest';
import {
  buildAuthHeaders, feedToSave, nameFromUrl, normalizeMongoExtendedJson, sampleSummary, sampleValue, type FeedAuth,
} from '@/src/features/listing-sources/domain/feedDetection';
import { dockState, feedHost, percentDone, progressCounts, progressPhase } from '@/src/features/listing-sources/domain/progressView';
import {
  RECENT_ITEMS_CAP, failedSession, newSession, processedStatus, sessionAfterEvent, sourceForSession, withProcessedItem,
  type ListingIngestProgressEvent,
} from '@/src/features/listing-sources/domain/ingestProgress';
import type { DetectResult, IngestStats } from '@/src/features/listing-sources/domain/listingSource';

const ev = (over: Partial<ListingIngestProgressEvent> = {}): ListingIngestProgressEvent => ({
  sourceId: 's', fetched: 10, processed: 0, imported: 0, updated: 0, failed: 0, deferred: 0, timestamp: 't', ...over,
});
const auth = (over: Partial<FeedAuth> = {}): FeedAuth => ({
  type: 'none', bearerToken: '', apiKeyHeader: 'X-API-Key', apiKeyValue: '', basicUser: '', basicPass: '', extraHeaders: [], ...over,
});
const detected: DetectResult = { adapterType: 'jsonFeed', adapterConfig: { url: 'https://d.example/x', inlineJson: 'old', endpoint: 'old' }, fieldMap: { title: 't' }, hint: '' };

describe('feedDetection', () => {
  it('unwraps MongoDB Extended JSON, leaving other values alone', () => {
    expect(normalizeMongoExtendedJson({ a: { $oid: 'x' }, b: [{ $numberInt: '7' }], c: { $date: 5 }, d: { $numberLong: 'n' }, e: 'plain' }))
      .toEqual({ a: 'x', b: [7], c: 5, d: 'n', e: 'plain' }); // a non-numeric $numberLong unwraps to its text (as before)
  });

  it('builds the auth headers per type, trimming and skipping blanks', () => {
    expect(buildAuthHeaders(auth())).toEqual({});
    expect(buildAuthHeaders(auth({ type: 'apiKey', apiKeyHeader: ' K ', apiKeyValue: ' v ' }))).toEqual({ K: 'v' });
    expect(buildAuthHeaders(auth({ type: 'apiKey', apiKeyValue: '' }))).toEqual({});
    expect(buildAuthHeaders(auth({ type: 'bearer', bearerToken: 'x', extraHeaders: [{ key: 'A', value: '1' }, { key: ' ', value: '2' }] })))
      .toEqual({ Authorization: 'Bearer x', A: '1' });
  });

  it('names a feed after its host, or nothing for a bad URL', () => {
    expect(nameFromUrl('https://www.a.example/x')).toBe('a.example');
    expect(nameFromUrl('not a url')).toBeNull();
  });

  it('reads sample values by path and summarises the sample through the field map', () => {
    const sample = { name: 'Villa', media: { images: ['i0', 'i1'] }, cost: 5 };
    expect(sampleValue(sample, 'media.images.[1]')).toBe('i1');
    // Existing quirk, kept: `key[0]` indexes the parent object, not the array (recorded as an open item).
    expect(sampleValue(sample, 'media.images[1]')).toBe('');
    expect(sampleValue(sample, 'missing.deep')).toBe('');
    expect(sampleSummary(sample, { price: 'cost', imageUrl: 'media.images.[0]' })).toEqual({ title: 'Villa', price: '5', city: '', image: 'i0' });
  });

  it('saves a pasted sample inline without an API URL, and with one as the endpoint', () => {
    const base = { method: 'sampleJson' as const, url: '', name: '', detected, fieldMap: { title: 't' }, sampleJson: '[{"a":1,}]' };
    const inline = feedToSave({ ...base, apiUrl: '' });
    expect(inline).toMatchObject({ name: 'd.example', baseUrl: 'https://d.example/x', enabled: true });
    expect(inline.adapterConfig).toEqual({ url: 'https://d.example/x', inlineJson: '[{"a":1}]' });
    const endpoint = feedToSave({ ...base, apiUrl: ' https://api.example/l ' });
    expect(endpoint.adapterConfig).toEqual({ url: 'https://d.example/x', endpoint: 'https://api.example/l' });
    const noUrl = feedToSave({ ...base, apiUrl: '', detected: { ...detected, adapterConfig: {} } });
    expect(noUrl).toMatchObject({ name: 'Pasted JSON', baseUrl: 'manual://imported' });
    expect(feedToSave({ ...base, method: 'url', url: ' https://x.example ', apiUrl: '', name: ' Mine ' }))
      .toMatchObject({ name: 'Mine', baseUrl: 'https://x.example' });
  });
});

describe('progressView', () => {
  const stats = { sourceSlug: 's', fetched: 4, imported: 1, updated: 1, failed: 2, durationMs: 1, errors: ['boom'] } as IngestStats;

  it('takes counts from the event, else the final stats, else zeros', () => {
    expect(progressCounts(ev({ processed: 3 }), stats).processed).toBe(3);
    expect(progressCounts(null, stats)).toEqual({ fetched: 4, processed: 4, imported: 1, updated: 1, failed: 2, deferred: 0 });
    expect(progressCounts(null, undefined).fetched).toBe(0);
  });

  it('computes the percentage and the phase', () => {
    expect(percentDone({ fetched: 0, processed: 0 })).toBe(0);
    expect(percentDone({ fetched: 3, processed: 1 })).toBe(33);
    expect(percentDone({ fetched: 3, processed: 9 })).toBe(100);
    const zero = progressCounts(null, undefined);
    expect(progressPhase(false, undefined, zero)).toBe('discovering');
    expect(progressPhase(false, undefined, { ...zero, fetched: 2 })).toBe('syncing');
    expect(progressPhase(true, 'x', zero)).toBe('error');
    expect(progressPhase(true, 'x', { ...zero, imported: 1 })).toBe('finished');
  });

  it('shows the host of a real feed only', () => {
    expect(feedHost('https://www.agency.example/feed')).toBe('agency.example');
    expect(feedHost('manual://imported')).toBe('');
    expect(feedHost(undefined)).toBe('');
  });

  it('dock cards are errors only when nothing was found', () => {
    const s = newSession('s', 'Feed', 0);
    expect(dockState(s).phase).toBe('discovering');
    expect(dockState(failedSession(s, 'down', 't'))).toMatchObject({ phase: 'error', errorMessage: 'down' });
    expect(dockState(failedSession(sessionAfterEvent(s, ev({ processed: 2 })), 'down', 't')).phase).toBe('done');
    expect(dockState(sessionAfterEvent(s, ev({ processed: 5 })))).toMatchObject({ phase: 'syncing', percentage: 50 });
  });
});

describe('ingestProgress', () => {
  it('reads the status from the counter that grew', () => {
    expect(processedStatus(null, ev({ imported: 1, failed: 1 }))).toBe('imported');
    expect(processedStatus(ev({ updated: 1 }), ev({ updated: 1, deferred: 1 }))).toBe('deferred');
    expect(processedStatus(ev(), ev())).toBeNull();
  });

  it('appends the named listing, keeping the newest items, and returns the same list when nothing changed', () => {
    const items = Array.from({ length: RECENT_ITEMS_CAP }, (_, i) => ({ id: `i${i}`, status: 'imported' as const }));
    const next = withProcessedItem(items, null, ev({ failed: 1, currentItem: { id: 'new' } }));
    expect(next).toHaveLength(RECENT_ITEMS_CAP);
    expect(next[0].id).toBe('i1');
    expect(next.at(-1)).toEqual({ id: 'new', title: undefined, url: undefined, status: 'failed' });
    expect(withProcessedItem(items, null, ev({ failed: 1 }))).toBe(items);
  });

  it('a failed session keeps its counts and is done', () => {
    const running = sessionAfterEvent(newSession('s', 'Feed', 1), ev({ processed: 3, imported: 2 }));
    expect(failedSession(running, 'gone', 'now')).toMatchObject({
      isDone: true, current: { processed: 3, imported: 2, done: true, message: 'gone', timestamp: 'now' },
    });
  });

  it('builds the minimal source the progress window reads', () => {
    expect(sourceForSession(newSession('s1', 'Feed', 0))).toMatchObject({ id: 's1', name: 'Feed', baseUrl: '' });
  });
});
