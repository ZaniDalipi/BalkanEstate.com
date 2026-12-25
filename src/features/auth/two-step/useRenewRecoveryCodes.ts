import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authKeys } from '../api/authKeys';
import { renewRecoveryCodes } from './twoStepApi';

/** Makes new recovery codes and refreshes how many are left. */
export const useRenewRecoveryCodes = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: renewRecoveryCodes,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.secondStepStatus() }),
  });
};
