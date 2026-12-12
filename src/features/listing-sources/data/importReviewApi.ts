import { apiRequest } from '@/src/infrastructure/api';
import type {
  DraftKind,
  DraftStatus,
  ImportedDraft,
  ImportedDraftDetail,
  DraftPage,
  PendingCount,
  DraftPatch,
  BulkReviewResult,
} from '../domain/importDraft';

// The types live in the domain; re-exported so callers keep one import.
export type * from '../domain/importDraft';

/**
 * Review queue for listings fetched from the user's external feeds.
 * Nothing a feed fetches goes live until it is accepted here.
 */

const BASE = '/listing-sources/review';

export const listImportDrafts = (params: {
  status: DraftStatus;
  sourceId?: string;
  page?: number;
  limit?: number;
}): Promise<DraftPage> => {
  const qs = new URLSearchParams({ status: params.status });
  if (params.sourceId) qs.set('sourceId', params.sourceId);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  return apiRequest<DraftPage>(`${BASE}?${qs.toString()}`, { requiresAuth: true });
};

export const getImportDraft = async (id: string): Promise<ImportedDraftDetail> => {
  const res = await apiRequest<{ draft: ImportedDraftDetail }>(`${BASE}/${id}`, { requiresAuth: true });
  return res.draft;
};

export const getPendingImportCount = (): Promise<PendingCount> =>
  apiRequest<PendingCount>(`${BASE}/count`, { requiresAuth: true });

export const updateImportDraft = async (id: string, data: DraftPatch): Promise<ImportedDraft> => {
  const res = await apiRequest<{ draft: ImportedDraft }>(`${BASE}/${id}`, {
    method: 'PATCH',
    body: { data },
    requiresAuth: true,
  });
  return res.draft;
};

export const acceptImportDraft = (id: string): Promise<{ propertyId: string; kind: DraftKind }> =>
  apiRequest(`${BASE}/${id}/accept`, { method: 'POST', requiresAuth: true });

/** Link a listing published through the create-listing form back to its draft. */
export const linkImportDraft = (id: string, propertyId: string): Promise<{ propertyId: string }> =>
  apiRequest(`${BASE}/${id}/link`, { method: 'POST', body: { propertyId }, requiresAuth: true });

export const rejectImportDraft = (id: string): Promise<{ ok: true }> =>
  apiRequest(`${BASE}/${id}/reject`, { method: 'POST', requiresAuth: true });

export const restoreImportDraft = (id: string): Promise<{ ok: true }> =>
  apiRequest(`${BASE}/${id}/restore`, { method: 'POST', requiresAuth: true });

export const bulkReviewImportDrafts = (
  ids: string[],
  action: 'accept' | 'reject'
): Promise<BulkReviewResult> =>
  apiRequest<BulkReviewResult>(`${BASE}/bulk`, {
    method: 'POST',
    body: { ids, action },
    requiresAuth: true,
  });
