import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { myPlanKeys } from '@/src/shared/query/queryKeys';
import { enterAgentCode } from '../../data/myPlanApi';
import { codeErrorFrom, readAgentCode, type CodeError } from '../../domain/agentCode';

/** Checks the code, sends it, and reads the plan again when it worked. */
export function useEnterCode() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<CodeError | null>(null);
  const { mutate, isPending } = useMutation({
    mutationFn: enterAgentCode,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myPlanKeys.all });
      window.dispatchEvent(new Event('subscriptionUpdated'));
    },
    onError: (failure) => setError(codeErrorFrom(failure)),
  });

  const send = (raw: string): void => {
    const code = readAgentCode(raw);
    if (code.ok === false) { setError(code.error); return; }
    setError(null);
    mutate(code.value);
  };
  return { send, error, clearError: () => setError(null), isSending: isPending };
}
