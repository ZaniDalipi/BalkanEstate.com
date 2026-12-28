import { useMutation, useQueryClient } from '@tanstack/react-query';
import { agencyKeys } from '@/src/features/agencies/api/agencyKeys';
import { agencyTeamKeys } from '@/src/shared/query/queryKeys';
import { makeCodes } from '../../data/teamApi';

/** Makes codes for the free seats. They are listed under "Invite agents". */
export function useMakeCodes(agencyId: string) {
  const queryClient = useQueryClient();
  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => makeCodes(agencyId),
    // Also after an error: somebody else may have made them meanwhile
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: agencyKeys.all });
      return queryClient.invalidateQueries({ queryKey: agencyTeamKeys.of(agencyId) });
    },
  });
  return { make: () => mutate(), isMaking: isPending, hasFailed: isError };
}
