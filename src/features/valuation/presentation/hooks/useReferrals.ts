import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { referralKeys } from '@/src/shared/query/queryKeys';
import {
  fetchAgencyReferrals, fetchAgentInbox, fetchParticipation, joinReferralProgramme, optOutOfReferrals, transitionReferral,
  type ReferralStatus,
} from '../../data/referralApi';

export const useAgentInbox = () => useQuery({ queryKey: referralKeys.agentInbox(), queryFn: fetchAgentInbox, retry: false });

export const useAgencyReferrals = (agencyId: string) =>
  useQuery({ queryKey: referralKeys.agency(agencyId), queryFn: () => fetchAgencyReferrals(agencyId), retry: false });

export const useParticipation = () => useQuery({ queryKey: referralKeys.participation(), queryFn: fetchParticipation, retry: false });

export function useJoinProgramme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ version, capacity }: { version: string; capacity: number }) => joinReferralProgramme(version, capacity),
    onSuccess: () => void qc.invalidateQueries({ queryKey: referralKeys.participation() }),
  });
}

export function useOptOut() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: optOutOfReferrals, onSuccess: () => void qc.invalidateQueries({ queryKey: referralKeys.participation() }) });
}

export function useTransitionReferral() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: { id: string; to: ReferralStatus; key: string; payload?: Record<string, unknown> }) => transitionReferral(a.id, a.to, a.key, a.payload),
    onSuccess: () => void qc.invalidateQueries({ queryKey: referralKeys.all }),
  });
}
