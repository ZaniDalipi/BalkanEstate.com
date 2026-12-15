import { useMutation, useQueryClient } from '@tanstack/react-query';
import { agencyKeys, updateAgency, type AgencyDetail } from '@/src/features/agencies';

/** Save the agency profile form (the dashboard is its only user). */
export function useUpdateAgency() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ agencyId, agencyData }: { agencyId: string; agencyData: Partial<AgencyDetail> }) =>
      updateAgency(agencyId, agencyData),
    onSuccess: (result, { agencyId }) => {
      // The API answers `{ agency }`; the detail query holds the agency itself.
      queryClient.setQueryData(agencyKeys.detail(agencyId), result.agency);
      queryClient.invalidateQueries({ queryKey: agencyKeys.lists() });
    },
  });
  return { updateAgency: mutation.mutateAsync, isLoading: mutation.isPending, error: mutation.error };
}
