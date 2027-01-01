import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { myPlanKeys } from '@/src/shared/query/queryKeys';
import { redeemPlanCode } from '../../data/myPlanApi';
import { planCodeErrorFrom, readPlanCode, type PlanCodeError } from '../../domain/planCode';

/** Checks a plan code, sends it, and has every screen read the plan again when it worked. */
export function usePlanCode() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<PlanCodeError | null>(null);
  const { mutate, isPending, data: started } = useMutation({
    mutationFn: redeemPlanCode,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myPlanKeys.all });
      window.dispatchEvent(new Event('subscriptionUpdated'));
    },
    onError: (failure) => setError(planCodeErrorFrom(failure)),
  });
  const send = (raw: string): void => {
    const code = readPlanCode(raw);
    if (code.ok === false) { setError(code.error); return; }
    setError(null);
    mutate(code.value);
  };
  return { send, started, error, clearError: () => setError(null), isSending: isPending };
}
