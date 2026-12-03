import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createValuation, getValuationHistory } from '../../data/valuationApi';
import { valuationKeys } from '../../data/valuationKeys';
import type { ValuationInput } from '../../domain/valuation';

/**
 * Hook for creating a new property valuation
 */
export function useCreateValuation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ValuationInput) => createValuation(input),
    onSuccess: () => {
      // Invalidate valuation history
      queryClient.invalidateQueries({ queryKey: valuationKeys.history() });
    },
  });
}

/**
 * Hook for fetching user's valuation history
 */
export function useValuationHistory(limit = 10, enabled = true) {
  return useQuery({
    queryKey: valuationKeys.history(),
    queryFn: () => getValuationHistory(limit),
    staleTime: 2 * 60 * 1000, // 2 minutes
    enabled, // only fetch when signed in — the endpoint requires auth
    retry: false,
  });
}
