import { apiRequest } from '@/src/infrastructure/api';
import type {
  ListingSource,
  ListingSourceInput,
  IngestStats,
  ListingSourceStats,
  BulkDeleteResult,
  ClearImportsResult,
  PreviewJob,
  FetchPlan,
  ImportJob,
  DetectResult,
  DetectMethod,
  TermsStatus,
} from '../domain/listingSource';
import { fetchPlanQuery } from '../domain/listingSource';

// The types live in the domain; re-exported so callers keep one import.
export type * from '../domain/listingSource';
export { fetchPlanQuery } from '../domain/listingSource';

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

export const bulkDeleteMyListingSources = async (ids: string[]): Promise<BulkDeleteResult> => {
  return apiRequest<BulkDeleteResult>(`${BASE}/bulk-delete`, {
    method: 'POST',
    body: { ids },
    requiresAuth: true,
  });
};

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

export const getTermsStatus = async (): Promise<TermsStatus> => {
  return apiRequest<TermsStatus>(`${BASE}/terms-status`, { requiresAuth: true });
};

export const acceptTerms = async (): Promise<{ accepted: boolean; version: string }> => {
  return apiRequest<{ accepted: boolean; version: string }>(`${BASE}/accept-terms`, {
    method: 'POST',
    requiresAuth: true,
  });
};
