import { useQuery } from '@tanstack/react-query';
import { getLoginHistory } from '@/src/features/auth';
import { accountKeys } from '../../data/accountKeys';
import type { LoginEntry } from '../../domain/loginHistory';

/** The account's recent sign-in attempts; an unreadable history reads as empty, as before. */
export const useLoginHistory = () => useQuery({
  queryKey: accountKeys.loginHistory(),
  queryFn: async (): Promise<LoginEntry[]> => {
    try { return await getLoginHistory(); } catch { return []; }
  },
  staleTime: 0,
  retry: false,
});
