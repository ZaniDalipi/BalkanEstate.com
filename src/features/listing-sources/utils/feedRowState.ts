import type { ListingSource } from '../api/listingSourceApi';

/** What a feed row is doing right now, from the list's per-feed flags. */
export interface FeedRowFlags {
  isRunning: boolean;
  isPreviewing: boolean;
  isDeleting: boolean;
  isClearing: boolean;
}

/** Counts of an import that is running, as the sync session reports them. */
export interface LiveCounts {
  imported?: number;
  processed?: number;
  fetched?: number;
}

export interface FeedRowState {
  /** Deleting or clearing: the whole row is dimmed and inert. */
  busy: boolean;
  /** A fetch for review is running (and no import is). */
  fetchingPreview: boolean;
  /** Nothing new may start: a fetch or import runs, or the row is busy. */
  locked: boolean;
  /** The feed has imported listings that can be cleared. */
  hasImports: boolean;
  live: { imported: number; processed: number; total: number; pct: number };
}

export function feedRowState(
  flags: FeedRowFlags,
  source: Pick<ListingSource, 'listingsImported' | 'listingsUpdated'>,
  current?: LiveCounts | null
): FeedRowState {
  const busy = flags.isDeleting || flags.isClearing;
  const fetchingPreview = flags.isPreviewing && !flags.isRunning;
  const processed = current?.processed ?? 0;
  const total = current?.fetched ?? 0;
  return {
    busy,
    fetchingPreview,
    locked: flags.isRunning || fetchingPreview || busy,
    hasImports: source.listingsImported > 0 || source.listingsUpdated > 0,
    live: {
      imported: current?.imported ?? 0,
      processed,
      total,
      pct: total > 0 ? Math.round((processed / total) * 100) : 0,
    },
  };
}

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

/**
 * "3 minutes ago", "2 days ago" in the reader's language; "—" when the feed
 * never ran.
 */
export function formatLastRun(iso: string | undefined, locale: string, now: number = Date.now()): string {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const ms = Math.max(0, now - then);
  const fmt = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  for (const [unit, size] of UNITS) {
    if (ms >= size) return fmt.format(-Math.floor(ms / size), unit);
  }
  return fmt.format(0, 'second');
}
