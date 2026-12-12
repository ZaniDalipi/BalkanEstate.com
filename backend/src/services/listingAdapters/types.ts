import type { PageSkips } from './pageSkips';
import type { IListingSource, ListingAdapterType } from '../../models/ListingSource';

/**
 * Universal raw-listing shape returned by every adapter.
 * `id` is the source-side identifier used to dedupe via the
 * `(source, sourceListingId)` unique index on Property.
 * `raw` is the full, un-normalized payload — the normalizer
 * applies `source.fieldMap` to it.
 */
export interface RawListing {
  id: string;
  url?: string;
  raw: Record<string, unknown>;
}

/**
 * Listing pages already read in an earlier, unfinished fetch of the same
 * source. Adapters look here before fetching a page and keep each page they
 * read, so a fetch that was cut off continues where it stopped.
 */
export interface PageCache {
  get(url: string): Promise<string | undefined>;
  put(url: string, html: string): Promise<void>;
}

export interface FetchOptions {
  since?: Date;
  /** Max number of listings to return in a single run (safety cap). */
  limit?: number;
  /**
   * Ids or URLs of listings already imported. Adapters that read a page per
   * listing pass over these before reading them, and they don't count towards
   * `limit` — so "the next 100" means 100 listings not imported yet.
   */
  skip?: ReadonlySet<string>;
  /** Aborted when the fetch is cancelled (its feed was deleted): stop before the next request. */
  signal?: AbortSignal;
  /** Pages read before; see PageCache. */
  pageCache?: PageCache;
  /**
   * Called during long-running fetches so the ingest service can emit
   * intermediate socket progress events. `discovered` = total URLs found so
   * far (or, for a page-per-listing fetch, the pages / listings it will
   * read); `detailsFetched` = how far it is towards that; `skipped` = pages
   * read that were left out, by reason (see PageSkips).
   */
  onProgress?: (discovered: number, detailsFetched: number, skipped?: PageSkips) => void;
}

export interface SourceAdapter {
  readonly type: ListingAdapterType;
  fetchListings(source: IListingSource, options?: FetchOptions): Promise<RawListing[]>;
  fetchListing?(id: string, source: IListingSource): Promise<RawListing | null>;
}

export type AdapterFactory = (source: IListingSource) => SourceAdapter;
