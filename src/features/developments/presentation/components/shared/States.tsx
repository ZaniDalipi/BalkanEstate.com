import React from 'react';
import { cn } from '@/src/shared/utils/cn';
import { Shimmer } from './Shimmer';

/**
 * Placeholder rows while a list or a page loads: glass cards whose lines
 * shimmer (the app's loading look, see CLAUDE.md → "Loading is always shown").
 */
export const LoadingState: React.FC<{ rows?: number; className?: string }> = ({ rows = 3, className }) => (
  <div className={cn('space-y-3', className)} role="status" aria-busy="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="thumb-glass thumb-glass--panel thumb-glass--flat relative flex items-center gap-4 rounded-2xl p-4" aria-hidden="true">
        <Shimmer className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <Shimmer className="h-3.5" style={{ width: `${55 - (i % 3) * 10}%` }} />
          <Shimmer className="h-3 w-1/3" />
        </div>
      </div>
    ))}
  </div>
);

/** Placeholder lines for a short list inside a dialog or a picker, instead of a bare "Loading…". */
export const SkeletonList: React.FC<{ rows?: number; className?: string }> = ({ rows = 4, className }) => (
  <div className={cn('space-y-2 p-1', className)} role="status" aria-busy="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center gap-3 rounded-xl px-2 py-2" aria-hidden="true">
        <Shimmer className="h-9 w-9 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1 space-y-2">
          <Shimmer className="h-3" style={{ width: `${70 - (i % 3) * 12}%` }} />
          <Shimmer className="h-2.5 w-1/4" />
        </div>
      </div>
    ))}
  </div>
);

/** Neutral empty state with an optional action. */
export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, description, action, className }) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center',
      className
    )}
  >
    <p className="text-base font-medium text-foreground">{title}</p>
    {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/** Error state with an optional retry. Message is already localised by caller. */
export const ErrorState: React.FC<{ message: string; onRetry?: () => void; retryLabel?: string }> = ({
  message,
  onRetry,
  retryLabel,
}) => (
  <div
    role="alert"
    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200"
  >
    <p>{message}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="mt-2 font-medium underline underline-offset-2">
        {retryLabel ?? 'Retry'}
      </button>
    )}
  </div>
);
