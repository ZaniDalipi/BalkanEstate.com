import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchApproximateLocation } from '../data/visitorLocationApi';

const answer = (body: string, init: ResponseInit = {}) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, { status: 200, headers: { 'content-type': 'application/json' }, ...init }));

afterEach(() => vi.restoreAllMocks());

describe('fetchApproximateLocation', () => {
  it('reads the position the site function returns', async () => {
    answer(JSON.stringify({ location: { lat: 44.79, lng: 20.45 } }));
    await expect(fetchApproximateLocation()).resolves.toEqual({ lat: 44.79, lng: 20.45 });
  });

  it('is null when the function knows nothing', async () => {
    answer(JSON.stringify({ location: null }));
    await expect(fetchApproximateLocation()).resolves.toBeNull();
  });

  it('is null for the dev server index page, an error, a bad value or no network', async () => {
    answer('<!doctype html>', { headers: { 'content-type': 'text/html' } });
    await expect(fetchApproximateLocation()).resolves.toBeNull();
    answer('{}', { status: 500 });
    await expect(fetchApproximateLocation()).resolves.toBeNull();
    answer(JSON.stringify({ location: { lat: 120, lng: 20 } }));
    await expect(fetchApproximateLocation()).resolves.toBeNull();
    answer(JSON.stringify({ location: { lat: '44', lng: 20 } }));
    await expect(fetchApproximateLocation()).resolves.toBeNull();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    await expect(fetchApproximateLocation()).resolves.toBeNull();
  });
});
