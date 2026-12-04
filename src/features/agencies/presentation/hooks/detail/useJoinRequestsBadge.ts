import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { agencyKeys } from '../../../data/agencyKeys';

/**
 * The join-requests dialog and the count of requests that arrived while the
 * page was open. A new request refreshes the dialog's list and, for those who
 * manage the agency, opens it.
 */
export const useJoinRequestsBadge = (agencyId: string) => {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const open = () => {
    setIsOpen(true);
    setPending(0);
  };
  const close = () => {
    setIsOpen(false);
    setPending(0);
  };
  const onNewRequest = (canManage: boolean) => {
    setPending(n => n + 1);
    void queryClient.invalidateQueries({ queryKey: agencyKeys.joinRequests(agencyId) });
    if (canManage) setIsOpen(true);
  };
  return { isOpen, pending, open, close, onNewRequest };
};
