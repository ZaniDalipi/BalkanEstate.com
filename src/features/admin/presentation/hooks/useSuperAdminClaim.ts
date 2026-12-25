import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppContext } from '@/src/app/providers/AppContext';
import { userKeys } from '@/src/shared/query/queryKeys';
import { adminKeys } from '../../data/adminKeys';
import { UserRole } from '@/src/shared/types/models';
import { claimSuperAdmin, getSuperAdminStatus } from '../../data/superAdminApi';

/** Whether I may become the first super admin, and the action to do it. */
export function useSuperAdminClaim(enabled: boolean) {
  const qc = useQueryClient();
  const { dispatch } = useAppContext();
  const status = useQuery({
    queryKey: adminKeys.superAdminStatus(),
    queryFn: getSuperAdminStatus,
    enabled,
    staleTime: 60_000,
  });
  const claim = useMutation({
    mutationFn: () => claimSuperAdmin(),
    onSuccess: () => {
      dispatch({ type: 'UPDATE_USER', payload: { role: UserRole.SUPER_ADMIN } });
      void qc.invalidateQueries({ queryKey: adminKeys.superAdminStatus() });
      // Every cached admin user list and user (the lists are keyed by their filters).
      void qc.invalidateQueries({ queryKey: userKeys.admin() });
    },
  });
  return { status, claim };
}
