/**
 * What a route shows when rendering it throws: the app's own error screen
 * (reported to Sentry) instead of React Router's developer page. A stale
 * lazily-loaded chunk after a deploy is recovered by reloading, as the
 * ErrorBoundary does.
 */

import React, { useEffect, useMemo } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { ErrorFallback } from '@/src/app/components/ErrorBoundary';
import { captureError } from '@/src/infrastructure/monitoring/sentry';
import { isChunkLoadError, recoverFromStaleChunk } from '@/src/app/router/chunkRecovery';

function toError(value: unknown): Error {
  if (value instanceof Error) return value;
  if (isRouteErrorResponse(value)) return new Error(`${value.status} ${value.statusText}`);
  return new Error(typeof value === 'string' ? value : 'Unknown route error');
}

export default function RouteErrorPage() {
  const routeError = useRouteError();
  const error = useMemo(() => toError(routeError), [routeError]);

  useEffect(() => {
    if (isChunkLoadError(error)) {
      void recoverFromStaleChunk();
      return;
    }
    captureError(error, { level: 'route' });
  }, [error]);

  return (
    <ErrorFallback
      error={error}
      errorInfo={null}
      level="app"
      onReset={() => window.location.reload()}
    />
  );
}
