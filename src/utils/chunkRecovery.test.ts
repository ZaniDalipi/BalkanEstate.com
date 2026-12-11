import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { entryScriptOf, isChunkLoadError, recoverFromStaleChunk } from './chunkRecovery';

const page = (entry: string) =>
  `<!doctype html><html><head><script>var x = 1;</script><script type="module" crossorigin src="${entry}"></script></head><body></body></html>`;

const reload = vi.fn();

function serve(html: string | null) {
  const fetchMock = vi.fn(() =>
    html === null ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve(new Response(html, { status: 200 })),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  // The shared test setup stubs sessionStorage with one that keeps nothing; the throttle needs a real one.
  const store = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => store.clear(),
  });
  reload.mockReset();
  Object.defineProperty(window, 'location', { configurable: true, value: { ...window.location, origin: 'http://localhost', reload } });
  document.head.innerHTML = '<script type="module" crossorigin src="/assets/index.OLD123.js"></script>';
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.head.innerHTML = '';
});

describe('entryScriptOf', () => {
  it('finds the hashed entry script of a built page', () => {
    expect(entryScriptOf(page('/assets/index.AbC9.js'))).toBe('/assets/index.AbC9.js');
  });

  it('finds it with the attributes the other way round', () => {
    expect(entryScriptOf('<script src="/assets/index.Z1.js" type="module"></script>')).toBe('/assets/index.Z1.js');
  });

  it('is null for a page without one', () => {
    expect(entryScriptOf('<html><script>inline()</script></html>')).toBeNull();
  });
});

describe('recoverFromStaleChunk', () => {
  it('reloads when the server serves a newer build', async () => {
    serve(page('/assets/index.NEW456.js'));
    await recoverFromStaleChunk();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('leaves the page alone when the server still serves this build (the download failed on the connection)', async () => {
    serve(page('/assets/index.OLD123.js'));
    await recoverFromStaleChunk();
    expect(reload).not.toHaveBeenCalled();
  });

  it('leaves the page alone when the server cannot be reached', async () => {
    serve(null);
    await recoverFromStaleChunk();
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not even ask while the phone is offline', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const fetchMock = serve(page('/assets/index.NEW456.js'));
    await recoverFromStaleChunk();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('asks past the service worker cache', async () => {
    const fetchMock = serve(page('/assets/index.OLD123.js'));
    await recoverFromStaleChunk();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\?build-check=\d+/);
    expect(init.cache).toBe('no-store');
  });

  it('shares one check between listeners that see the same failure', async () => {
    const fetchMock = serve(page('/assets/index.NEW456.js'));
    await Promise.all([recoverFromStaleChunk(), recoverFromStaleChunk(), recoverFromStaleChunk()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads at most once in a short window, so it cannot loop', async () => {
    serve(page('/assets/index.NEW456.js'));
    await recoverFromStaleChunk();
    await recoverFromStaleChunk();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('isChunkLoadError', () => {
  it('recognises a failed dynamic import', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/x.js'))).toBe(true);
    expect(isChunkLoadError(new Error('something else'))).toBe(false);
  });
});
