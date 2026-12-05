import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { getCurrentSubscription, getMyStats, syncMyStats } from '../../data/profileStatsApi';
import { accountKeys } from '../../data/accountKeys';
import { statsFromUser, withListingFallback, type UserStats } from '../../domain/profileStats';
import type { StatsUser } from './statsUser';

/** Recounted numbers; else the stored ones; else the listing counts the user record carries. */
const readStats = async (user: StatsUser): Promise<UserStats> => {
  if (!tokenService.getAccessToken()) return statsFromUser(user);
  try {
    return withListingFallback(await syncMyStats(), user);
  } catch {
    try { return withListingFallback(await getMyStats(), user); } catch { return statsFromUser(user); }
  }
};

/**
 * The seller's numbers and plan. Opening the tab recounts the numbers; refresh
 * recounts again (falling back to a full read when the recount fails).
 */
export function useProfileStats(user: StatsUser) {
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const key = accountKeys.stats(user.id);

  const stats = useQuery({
    queryKey: key,
    queryFn: () => readStats(user),
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const subscription = useQuery({
    queryKey: accountKeys.subscription(user.id),
    queryFn: async () => {
      if (!tokenService.getAccessToken()) return null;
      try { return await getCurrentSubscription(); } catch { return null; }
    },
    refetchOnWindowFocus: false,
    retry: false,
  });

  const refresh = async () => {
    setSyncing(true);
    try {
      const fresh = await syncMyStats();
      queryClient.setQueryData<UserStats>(key, prev => ({ ...(prev ?? statsFromUser(user)), ...fresh }));
    } catch {
      await stats.refetch();
    } finally {
      setSyncing(false);
    }
  };

  return { stats: stats.data, loading: stats.isPending, subscription: subscription.data ?? null, syncing, refresh: () => void refresh() };
}
