import { lazy, type ComponentType } from 'react';
import { recoverFromStaleChunk } from '@/src/utils/chunkRecovery';

/** Waits before each new try: a phone that lost signal for a moment usually has it back by then. */
const RETRY_DELAYS_MS = [800, 2000];

async function importWithRetries<T>(importFn: () => Promise<T>): Promise<T> {
  for (const delay of RETRY_DELAYS_MS) {
    try {
      return await importFn();
    } catch {
      await new Promise((resolve) => window.setTimeout(resolve, delay));
    }
  }
  return importFn();
}

/**
 * `React.lazy` that survives a deploy and a weak connection.
 *
 * The download is tried again twice, a little apart, for a connection that
 * dropped for a moment. If it still fails, recoverFromStaleChunk reloads to a
 * clean bundle — but only when a new build has been deployed (a stale build
 * asks for hashed files that no longer exist); otherwise the error goes to the
 * nearest ErrorBoundary, and the page stays as it is.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(importFn: () => Promise<{ default: T }>) {
  return lazy(() =>
    importWithRetries(importFn).catch((err) => {
      void recoverFromStaleChunk();
      throw err;
    })
  );
}
