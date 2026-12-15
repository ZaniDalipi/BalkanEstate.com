import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { approveJoinRequest, getAgencyJoinRequests, rejectJoinRequest } from '../../data/agencyApi';
import { agencyKeys } from '../../data/agencyKeys';

/**
 * An agency's join requests while the dialog is open, and approving or
 * rejecting one (the list is asked for again afterwards, as before).
 */
export function useAgencyJoinRequests(agencyId: string, open: boolean) {
  const queryClient = useQueryClient();
  const key = agencyKeys.joinRequests(agencyId);
  const query = useQuery({
    queryKey: key,
    queryFn: async () => (await getAgencyJoinRequests(agencyId)).joinRequests || [],
    enabled: open && !!agencyId,
    // Every opening shows the requests as they are now.
    staleTime: 0,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const approve = useMutation({ mutationFn: approveJoinRequest, onSuccess: refresh });
  const reject = useMutation({ mutationFn: rejectJoinRequest, onSuccess: refresh });

  return {
    requests: query.data ?? [],
    loading: query.isPending || query.isFetching,
    approve: approve.mutateAsync,
    reject: reject.mutateAsync,
  };
}
