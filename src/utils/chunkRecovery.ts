// Recovery for stale-deploy chunk-load failures.
//
// After a deploy, Vite fingerprints every JS/CSS chunk with a new content hash
// and the old files are removed from the server. A client still running the
// previous build — an open tab, or (more commonly) a service worker serving a
// precached index.html that references the old hashes — will request a chunk
// like `auth.C3N3A8sS.js` that no longer exists. The SPA fallback then answers
// with index.html (Content-Type: text/html) and the browser reports
// "Failed to load module script … MIME type text/html".
//
// A plain window.location.reload() is NOT enough here: when the stale source is
// a precached service worker, the reload re-serves the very same stale HTML and
// the same chunk 404s again. So recovery must first tear down the service worker
// and every cache, then reload to fetch a clean bundle. Every recovery path in
// the app (index.tsx module-script listeners, the React ErrorBoundary, and the
// lazyWithRetry wrapper) funnels through this one function so behaviour and the
// loop-prevention throttle stay consistent.
//
// But a chunk also fails to load when the connection drops for a moment (a
// phone on weak signal, moving between cells). Reloading then is no fix: the
// page starts over, which users saw as the map "restarting". So before tearing
// anything down we ask the server which build it serves now, and recover only
// when that differs from the build that is running.

const HARD_RECOVER_KEY = 'be:hard-recover';
const THROTTLE_MS = 30000;
const BUILD_CHECK_TIMEOUT_MS = 6000;

/** Whether a recovery was attempted within the throttle window (so the caller backs off and the ErrorBoundary shows its fallback). */
function recentlyAttempted(): boolean {
  try {
    const last = Number(sessionStorage.getItem(HARD_RECOVER_KEY) || '0');
    return Boolean(last && Date.now() - last < THROTTLE_MS);
  } catch {
    // sessionStorage unavailable (private mode / blocked storage): we can't track loops here.
    return false;
  }
}

function recordAttempt(): void {
  try {
    sessionStorage.setItem(HARD_RECOVER_KEY, String(Date.now()));
  } catch {
    // see recentlyAttempted
  }
}

/** The hashed entry script an HTML page loads (`/assets/index.<hash>.js`), or null if it names none. */
export function entryScriptOf(html: string): string | null {
  const match = /<script[^>]*type=["']module["'][^>]*src=["']([^"']*\/assets\/[^"']+\.js)["']/i.exec(html)
    ?? /<script[^>]*src=["']([^"']*\/assets\/[^"']+\.js)["'][^>]*type=["']module["']/i.exec(html);
  if (!match) return null;
  try {
    return new URL(match[1], window.location.origin).pathname;
  } catch {
    return null;
  }
}

function runningEntryScript(): string | null {
  const script = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]');
  return script ? new URL(script.src, window.location.origin).pathname : null;
}

/**
 * Whether the server now serves a different build from the running one.
 * 'unreachable' when it can't be asked (offline, timeout): the failure was the
 * connection, and a reload would only start the page over.
 */
export async function deployChanged(): Promise<boolean | 'unreachable'> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'unreachable';
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), BUILD_CHECK_TIMEOUT_MS);
  try {
    // The query string keeps the service worker's precache (and any HTTP cache) out of it.
    const response = await fetch(`/?build-check=${Date.now()}`, { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
    if (!response.ok) return 'unreachable';
    const served = entryScriptOf(await response.text());
    const running = runningEntryScript();
    // Can't compare (dev server, unexpected page): keep the old behaviour and recover.
    if (!served || !running) return true;
    return served !== running;
  } catch {
    return 'unreachable';
  } finally {
    window.clearTimeout(timer);
  }
}

let checking: Promise<void> | null = null;

/**
 * Heuristic: does this error look like a stale-deploy chunk-load failure?
 * Covers the various messages browsers and bundlers use across engines.
 */
export function isChunkLoadError(error: unknown): boolean {
  const err = error as { message?: string; name?: string } | null;
  const message = err?.message || '';
  const name = err?.name || '';
  return (
    name === 'ChunkLoadError' ||
    message.includes('Loading chunk') ||
    message.includes('Loading CSS chunk') ||
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('error loading dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('Failed to load module script')
  );
}

/**
 * Hard recovery for a stale-deploy chunk failure: unregister every service
 * worker, delete every cache, then reload once to pull a fresh bundle. Only
 * when a new build has really been deployed (see deployChanged): a chunk that
 * failed on a weak connection leaves the page as it is, for the ErrorBoundary
 * to offer a retry. Throttled to once per short window so a problem recovery
 * cannot fix does not turn into an endless reload loop. Several listeners see
 * the same failure; they share one check.
 */
export function recoverFromStaleChunk(): Promise<void> {
  checking ??= (async () => {
    if (recentlyAttempted()) return;
    if ((await deployChanged()) !== true) return;
    recordAttempt();
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // best-effort cleanup; reload regardless
    }
    window.location.reload();
  })().finally(() => { checking = null; });
  return checking;
}
