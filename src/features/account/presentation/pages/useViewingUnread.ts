import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { getUnreadCountByTypes, markReadByTypes } from '../../data/accountApi';
import { accountKeys } from '../../data/accountKeys';
import { VIEWING_NOTIFICATION_TYPES } from '../../domain/accountConstants';

/** Unread viewing notifications (the dot on the tab); opening the viewings tab marks them read. */
export function useViewingUnread(viewingsOpen: boolean): number {
  const queryClient = useQueryClient();
  const token = tokenService.getAccessToken();
  const key = accountKeys.unreadByTypes(VIEWING_NOTIFICATION_TYPES);
  const { data: unread = 0 } = useQuery({
    queryKey: key,
    queryFn: () => getUnreadCountByTypes(VIEWING_NOTIFICATION_TYPES),
    enabled: !!token,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const { mutate: markRead, status, reset } = useMutation({
    mutationFn: () => markReadByTypes(VIEWING_NOTIFICATION_TYPES),
    onSuccess: () => queryClient.setQueryData(key, 0),
  });

  // Once per visit to the tab: a failure isn't retried until the tab is opened again.
  useEffect(() => {
    if (!viewingsOpen) { if (status !== 'idle') reset(); return; }
    if (unread > 0 && token && status === 'idle') markRead();
  }, [viewingsOpen, unread, token, status, markRead, reset]);

  return unread;
}
