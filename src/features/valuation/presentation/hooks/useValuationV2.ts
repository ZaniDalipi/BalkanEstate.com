import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { valuationV2Keys } from '@/src/shared/query/queryKeys';
import {
  createValuationV2, fetchAgentRecommendations, fetchMySellerRequests, fetchValuationTrend, fetchValuationV2,
  recalculateValuationV2, requestConsultation, sendValuationFeedback, subscribeValuationAlert, withdrawSellerRequest,
  type FeedbackVerdict,
} from '../../data/valuationV2Api';
import type { ValuationV2 } from '../../domain/valuationV2Types';

export function useValuationV2(id: string | null) {
  return useQuery({
    queryKey: valuationV2Keys.detail(id ?? ''),
    queryFn: () => fetchValuationV2(id as string),
    enabled: !!id,
    retry: false, // "not found" (or not yours) is a valid answer
    staleTime: Infinity, // a stored run never changes; recalculation makes a new one
  });
}

export function useCreateValuationV2() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => createValuationV2(body),
    onSuccess: (v: ValuationV2) => {
      qc.setQueryData(valuationV2Keys.detail(v.id), v);
      void qc.invalidateQueries({ queryKey: valuationV2Keys.history() });
    },
  });
}

export function useRecalculateValuationV2() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recalculateValuationV2(id),
    onSuccess: (v: ValuationV2) => qc.setQueryData(valuationV2Keys.detail(v.id), v),
  });
}

export const useValuationFeedback = (id: string) =>
  useMutation({ mutationFn: (verdict: FeedbackVerdict) => sendValuationFeedback(id, verdict) });

export const useValuationAlert = (id: string) =>
  useMutation({ mutationFn: (kind: 'value_update' | 'agent_available') => subscribeValuationAlert(id, kind) });

export function useAgentRecommendations(id: string, lang: string, enabled: boolean) {
  return useQuery({
    queryKey: valuationV2Keys.agents(id, lang),
    queryFn: () => fetchAgentRecommendations(id, lang),
    enabled,
    retry: false,
    staleTime: 10 * 60_000,
  });
}

export function useValuationTrend(id: string, enabled: boolean) {
  return useQuery({ queryKey: valuationV2Keys.trend(id), queryFn: () => fetchValuationTrend(id), enabled, retry: false, staleTime: 30 * 60_000 });
}

export function useRequestConsultation(valuationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, key }: { body: Record<string, unknown>; key: string }) => requestConsultation(valuationId, body, key),
    onSuccess: () => void qc.invalidateQueries({ queryKey: valuationV2Keys.myRequests() }),
  });
}

export function useMySellerRequests(enabled: boolean) {
  return useQuery({ queryKey: valuationV2Keys.myRequests(), queryFn: fetchMySellerRequests, enabled, retry: false });
}

export function useWithdrawSellerRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => withdrawSellerRequest(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: valuationV2Keys.myRequests() }),
  });
}
