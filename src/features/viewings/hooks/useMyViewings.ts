import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { socketService } from '@/services/socketService';
import { viewingKeys } from '@/src/shared/query/queryKeys';
import { getMyViewings } from '../api/viewingsApi';

/** The visits I asked for. An answer of the owner shows at once, without a reload. */
export function useMyViewings() {
  const queryClient = useQueryClient();
  useEffect(() => socketService.onNewNotification(({ type }: { type?: string }) => {
    if (type?.startsWith('viewing_')) void queryClient.invalidateQueries({ queryKey: viewingKeys.mine() });
  }), [queryClient]);
  return useQuery({ queryKey: viewingKeys.mine(), queryFn: getMyViewings, staleTime: 0 });
}
