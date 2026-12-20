/**
 * A feed's live fetch / import session as the dock and the progress window show
 * it, and the rule that turns a progress event into a processed listing.
 */
import type { IngestStats, ListingSource, PreviewListing } from './listingSource';

export interface ListingIngestProgressEvent {
  sourceId: string;
  fetched: number;
  processed: number;
  imported: number;
  updated: number;
  failed: number;
  deferred?: number;
  done?: boolean;
  message?: string;
  /** User-owned feed: counts are listings sent to the review queue. */
  reviewMode?: boolean;
  pendingReview?: number;
  currentItem?: {
    id: string;
    title?: string;
    url?: string;
  };
  monthlyUsage?: {
    monthlyAllowance: number;
    remaining: number;
  };
  timestamp: string;
}

export interface ProcessedItem {
  id: string;
  title?: string;
  url?: string;
  status: 'imported' | 'updated' | 'deferred' | 'failed';
}

export interface SyncSession {
  sourceId: string;
  sourceName: string;
  /** When the session was first registered (sync started). */
  startedAt: number;
  /** Latest progress event for this source. null until the first event arrives. */
  current: ListingIngestProgressEvent | null;
  /** Newest-last list of items, capped at 100. */
  recentItems: ProcessedItem[];
  /** Set to false once the user dismisses the session (after completion). */
  isDone: boolean;
  /** Once true, a dock notification has been shown for this completion. */
  notified: boolean;
  /** Final ingest stats captured from the API response (confirm-import path). */
  finalStats?: IngestStats;
  /** Server job running the import, polled for progress until it finishes. */
  jobId?: string;
}

export interface PendingPreview {
  sourceId: string;
  sourceName: string;
  previewId: string;
  items: PreviewListing[];
  /** The fetch left out listings already imported. */
  newOnly?: boolean;
}

export interface FetchingPreview {
  sourceId: string;
  sourceName: string;
  startedAt: number;
  /** Server job running the fetch; unset until the server has accepted it. */
  jobId?: string;
  /** Listings found so far on the source's catalogue pages. */
  found: number;
  /** Listing pages read so far. */
  detailsFetched: number;
  /** The owner asked to stop it; waiting for the server to confirm. */
  stopping?: boolean;
}

/** Most processed listings a session keeps (the newest). */
export const RECENT_ITEMS_CAP = 100;

/**
 * What happened to the listing an event reports, read from the counter that
 * grew since the previous event: imported, then updated, deferred, failed.
 * Null when no counter grew.
 */
export const processedStatus = (
  previous: ListingIngestProgressEvent | null,
  event: ListingIngestProgressEvent,
): ProcessedItem['status'] | null => {
  if (event.imported > (previous?.imported ?? 0)) return 'imported';
  if (event.updated > (previous?.updated ?? 0)) return 'updated';
  if ((event.deferred ?? 0) > (previous?.deferred ?? 0)) return 'deferred';
  if (event.failed > (previous?.failed ?? 0)) return 'failed';
  return null;
};

/**
 * The processed listings after `event`: its listing appended when a counter
 * grew and the event names the listing, keeping the newest `RECENT_ITEMS_CAP`.
 * Returns `items` itself when nothing was added.
 */
export const withProcessedItem = (
  items: ProcessedItem[],
  previous: ListingIngestProgressEvent | null,
  event: ListingIngestProgressEvent,
): ProcessedItem[] => {
  const status = processedStatus(previous, event);
  if (!status || !event.currentItem) return items;
  const { id, title, url } = event.currentItem;
  const next = [...items, { id, title, url, status }];
  return next.length > RECENT_ITEMS_CAP ? next.slice(-RECENT_ITEMS_CAP) : next;
};

/**
 * Build the minimal `ListingSource`-shaped object the modal needs from a session.
 * The modal only ever reads `name` and `baseUrl`, so we don't have to pipe a
 * full source through here — sync sessions carry their own name.
 */
export const sourceForSession = (session: SyncSession): ListingSource => ({
  id: session.sourceId,
  userId: undefined as unknown as string,
  name: session.sourceName,
  slug: session.sourceId,
  baseUrl: '',
  enabled: true,
  adapterType: 'jsonFeed',
  adapterConfig: {},
  fieldMap: {},
  schedule: undefined,
  rateLimitRpm: undefined,
  acceptedTermsAt: undefined,
  lastRunAt: undefined,
  lastSuccessAt: undefined,
  lastErrorMessage: undefined,
  listingsImported: 0,
  listingsUpdated: 0,
  listingsFailed: 0,
  createdAt: '',
  updatedAt: '',
});

/** A just-started sync: no progress yet. */
export const newSession = (sourceId: string, sourceName: string, startedAt: number): SyncSession => ({
  sourceId,
  sourceName,
  startedAt,
  current: null,
  recentItems: [],
  isDone: false,
  notified: false,
});

/**
 * The session failed: a synthesised "done with error" event, so the dock and
 * window pick up the failure even when no progress event arrived (e.g. an
 * immediate HTTP 4xx). The counts so far are kept.
 */
export const failedSession = (existing: SyncSession, errorMessage: string, timestamp: string): SyncSession => {
  const synthetic: ListingIngestProgressEvent = {
    sourceId: existing.sourceId,
    fetched: existing.current?.fetched ?? 0,
    processed: existing.current?.processed ?? 0,
    imported: existing.current?.imported ?? 0,
    updated: existing.current?.updated ?? 0,
    failed: existing.current?.failed ?? 0,
    deferred: existing.current?.deferred ?? 0,
    done: true,
    message: errorMessage,
    timestamp,
  };
  return { ...existing, current: synthetic, isDone: true };
};

/** The session after a progress event: its counts, the processed listing, done once an event says so. */
export const sessionAfterEvent = (existing: SyncSession, event: ListingIngestProgressEvent): SyncSession => ({
  ...existing,
  current: event,
  recentItems: withProcessedItem(existing.recentItems, existing.current, event),
  isDone: existing.isDone || Boolean(event.done),
});
