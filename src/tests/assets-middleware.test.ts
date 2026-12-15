import { describe, it, expect } from 'vitest';
import { onRequest } from '../../functions/assets/_middleware';

/** The /assets/* Pages middleware: which answers may be cached for a year. */
const run = (status: number, contentType: string) =>
  onRequest({ next: async () => new Response(status === 304 ? null : 'body', { status, headers: { 'content-type': contentType } }) });

describe('assets middleware', () => {
  it('caches a real asset as immutable', async () => {
    const res = await run(200, 'application/javascript');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
  });

  it('turns the SPA HTML fallback for a missing asset into an uncached 404', async () => {
    const res = await run(200, 'text/html');
    expect(res.status).toBe(404);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('never caches an error, so a one-off 500 is not kept for a year', async () => {
    for (const status of [500, 503, 404]) {
      const res = await run(status, 'text/plain');
      expect(res.status).toBe(status);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('keeps a 304 revalidation immutable', async () => {
    const res = await run(304, 'application/javascript');
    expect(res.status).toBe(304);
    expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
  });
});
