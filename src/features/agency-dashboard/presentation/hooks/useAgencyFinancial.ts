import { useQuery } from '@tanstack/react-query';
import { agencyDashboardKeys } from '../../data/agencyDashboardKeys';
import { getDashboardFinancial } from '../../data/agencyDashboardApi';
import type { FinancialData } from '../../domain/dashboardTypes';

export function useAgencyFinancial(agencyId: string) {
  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery<FinancialData>({
    queryKey: agencyDashboardKeys.financial(agencyId),
    queryFn: () => getDashboardFinancial(agencyId),
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: !!agencyId,
  });

  return { financial: data ?? null, isLoading, error, refetch };
}
