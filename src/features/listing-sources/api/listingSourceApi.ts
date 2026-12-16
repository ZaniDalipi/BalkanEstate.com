import { apiRequest } from '@/src/shared/api';

export type ListingAdapterType = 'rss' | 'jsonFeed' | 'xmlFeed' | 'jsonLd' | 'customApi' | 'htmlScrape';

export interface ListingSource {
  id: string;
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

const BASE = '/listing-sources';

export const listMyListingSources = async (): Promise<ListingSource[]> => {
  const res = await apiRequest<{ sources: ListingSource[] }>(BASE, { requiresAuth: true });
  return res.sources;
};

export const getMyListingSource = async (id: string): Promise<ListingSource> => {
  const res = await apiRequest<{ source: ListingSource }>(`${BASE}/${id}`, { requiresAuth: true });
  return res.source;
};

export const createMyListingSource = async (
  input: ListingSourceInput
): Promise<ListingSource> => {
  const res = await apiRequest<{ source: ListingSource }>(BASE, {
    method: 'POST',
    body: input,
    requiresAuth: true,
  });
  return res.source;
};

export const updateMyListingSource = async (
  id: string,
  patch: Partial<ListingSourceInput>
): Promise<ListingSource> => {
  const res = await apiRequest<{ source: ListingSource }>(`${BASE}/${id}`, {
    method: 'PUT',
    body: patch,
    requiresAuth: true,
  });
  return res.source;
};

export const deleteMyListingSource = async (id: string): Promise<void> => {
  await apiRequest<{ ok: true }>(`${BASE}/${id}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
};

export interface BulkDeleteResult {
  ok: true;
  deleted: number;
  deletedSlugs: string[];
}

export const bulkDeleteMyListingSources = async (ids: string[]): Promise<BulkDeleteResult> => {
  return apiRequest<BulkDeleteResult>(`${BASE}/bulk-delete`, {
    method: 'POST',
    body: { ids },
    requiresAuth: true,
  });
};

export interface ClearImportsResult {
  ok: true;
  deleted: number;
  source: ListingSource;
}

export const clearMyListingSourceImports = async (id: string): Promise<ClearImportsResult> => {
  return apiRequest<ClearImportsResult>(`${BASE}/${id}/clear-imports`, {
    method: 'POST',
    requiresAuth: true,
  });
};

export const runMyListingSource = async (
  id: string,
  options?: { fullRefresh?: boolean; limit?: number }
): Promise<IngestStats> => {
  const params = new URLSearchParams();
  if (options?.fullRefresh) params.append('fullRefresh', 'true');
  if (options?.limit) params.append('limit', String(options.limit));
  const qs = params.toString();
  const res = await apiRequest<{ stats: IngestStats }>(
    `${BASE}/${id}/run${qs ? `?${qs}` : ''}`,
    { method: 'POST', requiresAuth: true }
  );
  return res.stats;
};

export const getMyListingSourceStats = async (id: string): Promise<ListingSourceStats> => {
  return apiRequest<ListingSourceStats>(`${BASE}/${id}/stats`, { requiresAuth: true });
};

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

/** Start fetching a feed's listings for review. Returns at once with a job to poll. */
export const startMyListingSourcePreview = async (
  id: string,
  plan?: FetchPlan
): Promise<PreviewJob> => {
  const params = fetchPlanQuery(plan);
  const res = await apiRequest<{ job: PreviewJob }>(`${BASE}/${id}/preview${params}`, {
    method: 'POST',
    requiresAuth: true,
  });
  return res.job;
};

/**
 * Stop the fetch running for a feed. What it read is kept on the server, so
 * the feed then offers to continue. `stopped` is 0 when none was running.
 */
export const stopMyListingSourcePreview = async (id: string): Promise<{ stopped: number }> =>
  apiRequest<{ stopped: number }>(`${BASE}/${id}/preview/stop`, { method: 'POST', requiresAuth: true });

export const getMyListingSourcePreviewJob = async (id: string, jobId: string): Promise<PreviewJob> => {
  const res = await apiRequest<{ job: PreviewJob }>(`${BASE}/${id}/preview/${jobId}`, { requiresAuth: true });
  return res.job;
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

/**
 * Import the approved listings. Starts a server job and returns it at once;
 * with nothing approved the server answers with empty stats instead.
 */
export const confirmMyListingSourceImport = async (
  id: string,
  previewId: string,
  approvedIds: string[]
): Promise<{ job?: ImportJob; stats?: IngestStats }> =>
  apiRequest<{ job?: ImportJob; stats?: IngestStats }>(`${BASE}/${id}/confirm-import`, {
    method: 'POST',
    body: { previewId, approvedIds },
    requiresAuth: true,
  });

/** Continue an import that was cut off: import the approved listings still waiting. */
export const resumeMyListingSourceImport = async (id: string): Promise<ImportJob> => {
  const res = await apiRequest<{ job: ImportJob }>(`${BASE}/${id}/resume-import`, {
    method: 'POST',
    requiresAuth: true,
  });
  return res.job;
};

export const getMyListingSourceImportJob = async (id: string, jobId: string): Promise<ImportJob> => {
  const res = await apiRequest<{ job: ImportJob }>(`${BASE}/${id}/import/${jobId}`, { requiresAuth: true });
  return res.job;
};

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

export const detectFeed = async (
  method: DetectMethod,
  payload: { url?: string; sampleJson?: string; authHeaders?: Record<string, string> }
): Promise<DetectResult> => {
  return apiRequest<DetectResult>(`${BASE}/detect`, {
    method: 'POST',
    body: { method, ...payload },
    requiresAuth: true,
  });
};

export interface TermsStatus {
  accepted: boolean;
  version: string;
  acceptedAt: string | null;
}

export const getTermsStatus = async (): Promise<TermsStatus> => {
  return apiRequest<TermsStatus>(`${BASE}/terms-status`, { requiresAuth: true });
};

export const acceptTerms = async (): Promise<{ accepted: boolean; version: string }> => {
  return apiRequest<{ accepted: boolean; version: string }>(`${BASE}/accept-terms`, {
    method: 'POST',
    requiresAuth: true,
  });
};
