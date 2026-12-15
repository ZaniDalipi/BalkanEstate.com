/**
 * The agency dashboard's requests. The answers are shaped for the screens by
 * the domain mappers (the server's field names differ).
 */
import { apiRequest } from '@/src/infrastructure/api';
import type {
  AnalyticsData, BulkActionRequest, DashboardAgent, DashboardInquiry, DashboardProperty, FinancialData,
  InquiryFilters, OverviewData, PaginatedResponse, PropertyFilters, TeamFeedItem, TeamNote,
} from '../domain/dashboardTypes';
import {
  listIn, teamNoteBody, toAgent, toAnalytics, toCreatedNote, toFeedItem, toInquiry, toOverview, toPage, toProperty, toTeamNote,
} from '../domain/dashboardMappers';
import { analyticsCsv, toFinancial } from '../domain/dashboardFinancial';

type Raw = Record<string, unknown>;

const BASE = '/agency-dashboard';

/** `?a=1&b=2` from the set values (in the given order), or ''. */
const queryOf = (entries: Array<[string, string | number | undefined]>): string => {
  const params = new URLSearchParams();
  for (const [key, value] of entries) if (value) params.append(key, String(value));
  const query = params.toString();
  return query ? `?${query}` : '';
};

// --- Overview and agents ---

export const getAgencyOverview = async (agencyId: string): Promise<OverviewData> =>
  toOverview(await apiRequest<Raw>(`${BASE}/${agencyId}/overview`, { requiresAuth: true, encryptResponse: true }));

export const getDashboardAgents = async (agencyId: string): Promise<DashboardAgent[]> => {
  const raw = await apiRequest<Raw>(`${BASE}/${agencyId}/agents`, { requiresAuth: true, encryptResponse: true });
  return listIn(raw, 'agents').map(toAgent);
};

export const getDashboardAgentDetail = (agencyId: string, agentId: string): Promise<DashboardAgent> =>
  apiRequest(`${BASE}/${agencyId}/agents/${agentId}`, { requiresAuth: true });

// --- Properties ---

export const getDashboardProperties = async (agencyId: string, filters?: PropertyFilters): Promise<PaginatedResponse<DashboardProperty>> => {
  const query = queryOf([
    ['status', filters?.status], ['agentId', filters?.agentId], ['listingType', filters?.propertyType],
    ['dateFrom', filters?.dateFrom], ['dateTo', filters?.dateTo], ['page', filters?.page], ['limit', filters?.limit],
  ]);
  const raw = await apiRequest<Raw>(`${BASE}/${agencyId}/properties${query}`, { requiresAuth: true });
  return toPage(raw, 'properties', toProperty);
};

export const bulkPropertyAction = async (agencyId: string, request: BulkActionRequest): Promise<{ success: boolean; affected: number }> => {
  // The server calls "promote" "activate".
  const action = request.action === 'promote' ? 'activate' : request.action;
  const result = await apiRequest<Raw>(`${BASE}/${agencyId}/properties/bulk-action`, {
    method: 'POST', body: { propertyIds: request.propertyIds, action }, requiresAuth: true,
  });
  return { success: true, affected: (result.affected as number) ?? 0 };
};

// --- Inquiries ---

export const getDashboardInquiries = async (agencyId: string, filters?: InquiryFilters): Promise<PaginatedResponse<DashboardInquiry>> => {
  const query = queryOf([
    ['status', filters?.status], ['agentId', filters?.agentId], ['dateFrom', filters?.dateFrom],
    ['dateTo', filters?.dateTo], ['page', filters?.page], ['limit', filters?.limit],
  ]);
  const raw = await apiRequest<Raw>(`${BASE}/${agencyId}/inquiries${query}`, { requiresAuth: true, encryptResponse: true });
  return toPage(raw, 'inquiries', toInquiry);
};

export const assignInquiry = (agencyId: string, inquiryId: string, agentId: string): Promise<DashboardInquiry> =>
  apiRequest(`${BASE}/${agencyId}/inquiries/${inquiryId}/assign`, {
    method: 'PUT', body: { assignToAgentId: agentId }, requiresAuth: true,
  });

// --- Analytics ---

export const getDashboardAnalytics = async (agencyId: string, range?: string): Promise<AnalyticsData> => {
  const params = range ? `?period=${range}` : '';
  return toAnalytics(await apiRequest<Raw>(`${BASE}/${agencyId}/analytics${params}`, { requiresAuth: true }));
};

export const exportAnalyticsCsv = async (agencyId: string, range: string): Promise<Blob> => {
  const params = range ? `?period=${range}` : '';
  const data = await apiRequest<Raw>(`${BASE}/${agencyId}/analytics/export${params}`, { requiresAuth: true });
  return new Blob([analyticsCsv(data)], { type: 'text/csv' });
};

// --- Financial ---

export const getDashboardFinancial = async (agencyId: string): Promise<FinancialData> =>
  toFinancial(await apiRequest<Raw>(`${BASE}/${agencyId}/financial`, { requiresAuth: true, encryptResponse: true }));

// --- Team ---

export const getTeamFeed = async (agencyId: string): Promise<TeamFeedItem[]> =>
  listIn(await apiRequest<Raw>(`${BASE}/${agencyId}/team-feed`, { requiresAuth: true }), 'feed').map(toFeedItem);

export const getTeamNotes = async (agencyId: string): Promise<TeamNote[]> =>
  listIn(await apiRequest<Raw>(`${BASE}/${agencyId}/team-notes`, { requiresAuth: true }), 'notes').map(toTeamNote);

export const createTeamNote = async (
  agencyId: string,
  note: { content: string; propertyId?: string; type: TeamNote['type'] },
): Promise<TeamNote> => {
  const result = await apiRequest<Raw>(`${BASE}/${agencyId}/team-notes`, {
    method: 'POST', body: teamNoteBody(note), requiresAuth: true,
  });
  return toCreatedNote(result, note);
};

export const deleteTeamNote = (agencyId: string, noteId: string): Promise<{ success: boolean }> =>
  apiRequest(`${BASE}/${agencyId}/team-notes/${noteId}`, { method: 'DELETE', requiresAuth: true });
