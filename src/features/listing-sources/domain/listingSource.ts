/** Feeds (listing sources), fetch and import jobs: the shapes the API sends and takes. */

export type ListingAdapterType = 'rss' | 'jsonFeed' | 'xmlFeed' | 'jsonLd' | 'customApi' | 'htmlScrape';

export interface ListingSource {
  id: string;
  /** When the owner accepted the scraping terms (HTML adapters only). */
  acceptedTermsAt?: string;
  userId?: string;
  name: string;
  slug: string;
  baseUrl: string;
  enabled: boolean;
  adapterType: ListingAdapterType;
  adapterConfig: Record<string, unknown>;
  fieldMap: Record<string, string>;
  schedule?: string;
  rateLimitRpm?: number;
  lastRunAt?: string;
  lastSuccessAt?: string;
  lastErrorMessage?: string;
  /** Code of the last failure when it is a known one (e.g. a settings problem), to translate. */
  lastErrorCode?: string;
  listingsImported: number;
  listingsUpdated: number;
  listingsFailed: number;
  /** What an unfinished fetch or import left to continue (set by the feed list). */
  resume?: ResumeState;
  createdAt: string;
  updatedAt: string;
}

/** An unfinished fetch or import of a feed, kept on the server so it can be continued. */
export interface ResumeState {
  /** The latest fetch didn't finish: how far it got, and the batch it was for. */
  fetch?: {
    /** `running` = still going on the server (e.g. after the page was reloaded). */
    status: 'running' | 'interrupted' | 'failed';
    found: number;
    read: number;
    limit?: number;
    newOnly?: boolean;
    error?: string;
  };
  /** Approved listings not imported yet. */
  importQueued: number;
}

export interface ListingSourceInput {
  name: string;
  slug?: string;
  baseUrl: string;
  enabled?: boolean;
  adapterType: ListingAdapterType;
  adapterConfig?: Record<string, unknown>;
  fieldMap?: Record<string, string>;
  schedule?: string;
  rateLimitRpm?: number;
}

export interface IngestStats {
  sourceSlug: string;
  fetched: number;
  imported: number;
  updated: number;
  failed: number;
  deferred?: number;
  errors: string[];
  durationMs: number;
  /** Count of all properties from this source currently missing address, city, or price. */
  incompleteCount?: number;
  /** True for user-owned feeds: imported/updated were sent to the review queue, not published. */
  reviewMode?: boolean;
  /** Owner's pending review count after the run (review mode only). */
  pendingReview?: number;
  monthlyUsage?: {
    monthlyAllowance: number;
    created: number;
    remaining: number;
  };
}

export interface RecentImportedListing {
  _id: string;
  title?: string;
  city?: string;
  country?: string;
  price?: number;
  sourceListingId?: string;
  sourceUrl?: string;
  sourceFetchedAt?: string;
}

export interface ListingSourceStats {
  source: Pick<
    ListingSource,
    | 'id'
    | 'slug'
    | 'enabled'
    | 'adapterType'
    | 'lastRunAt'
    | 'lastSuccessAt'
    | 'lastErrorMessage'
    | 'listingsImported'
    | 'listingsUpdated'
    | 'listingsFailed'
  >;
  recent: RecentImportedListing[];
}

export interface BulkDeleteResult {
  ok: true;
  deleted: number;
  deletedSlugs: string[];
}

export interface ClearImportsResult {
  ok: true;
  deleted: number;
  source: ListingSource;
}

export interface PreviewListing {
  rawId: string;
  title?: string;
  price?: number;
  city?: string;
  country?: string;
  propertyType?: string;
  beds?: number;
  baths?: number;
  sqft?: number;
  imageUrl?: string;
  sourceUrl?: string;
  isNew: boolean;
}

export interface PreviewResult {
  previewId: string;
  items: PreviewListing[];
  fetched: number;
}

interface PreviewJobBase {
  jobId: string;
  sourceId: string;
  startedAt: number;
  /** Listings found so far on the source's catalogue pages. */
  found: number;
  /** Listing pages read so far. */
  detailsFetched: number;
}

/** A feed preview running on the server: poll it until it is done or failed. */
export type PreviewJob =
  | (PreviewJobBase & { status: 'running' })
  | (PreviewJobBase & { status: 'done'; result: PreviewResult })
  | (PreviewJobBase & { status: 'failed'; error: string; errorCode?: string });

/** How much of a feed one fetch reads: everything, or a batch. */
export interface FetchPlan {
  /** At most this many listings; unset = the whole feed. */
  limit?: number;
  /** Leave out listings already imported, so a batch is the next N new ones. */
  newOnly?: boolean;
}

/** `?limit=N&newOnly=true` for a plan; empty for the whole feed. */
export const fetchPlanQuery = (plan?: FetchPlan): string => {
  const params = new URLSearchParams();
  if (plan?.limit) params.set('limit', String(plan.limit));
  if (plan?.newOnly) params.set('newOnly', 'true');
  const query = params.toString();
  return query ? `?${query}` : '';
};

/** Progress of an import as the server reports it (the same as a socket progress event). */
export interface ImportProgress {
  fetched: number;
  processed: number;
  imported: number;
  updated: number;
  failed: number;
  deferred?: number;
  done?: boolean;
  message?: string;
  reviewMode?: boolean;
  pendingReview?: number;
  currentItem?: { id: string; title?: string; url?: string };
  monthlyUsage?: { monthlyAllowance: number; remaining: number };
}

export interface ImportedItem {
  id: string;
  title?: string;
  url?: string;
  status: 'imported' | 'updated' | 'deferred' | 'failed';
}

interface ImportJobBase {
  jobId: string;
  sourceId: string;
  startedAt: number;
  current: ImportProgress | null;
  /** Most recent processed listings, newest last. */
  recentItems: ImportedItem[];
}

/** An import running on the server: poll it until it is done or failed. */
export type ImportJob =
  | (ImportJobBase & { status: 'running' })
  | (ImportJobBase & { status: 'done'; stats: IngestStats })
  | (ImportJobBase & { status: 'failed'; error: string; errorCode?: string });

export type CoverageField =
  | 'title' | 'price' | 'location' | 'photos'
  | 'bedrooms' | 'bathrooms' | 'area' | 'mapPosition' | 'propertyType' | 'listingType';

/** Whether the feed's sample listing has one of the fields that make a good listing. */
export interface CoverageItem {
  field: CoverageField;
  /** A listing can't be published without it. */
  required: boolean;
  found: boolean;
}

export interface DetectResult {
  adapterType: ListingAdapterType;
  adapterConfig: Record<string, unknown>;
  fieldMap: Record<string, string>;
  sample?: Record<string, unknown>;
  hint: string;
  /** Field checklist, for feeds whose sample is a whole listing (JSON, XML, API). */
  coverage?: CoverageItem[];
}

export type DetectMethod = 'url' | 'rss' | 'sampleJson' | 'customApi';

export interface TermsStatus {
  accepted: boolean;
  version: string;
  acceptedAt: string | null;
}
