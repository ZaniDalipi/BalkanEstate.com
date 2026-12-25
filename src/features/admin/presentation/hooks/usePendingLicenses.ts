import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getPendingLicenses, approveLicense, rejectLicense, type PendingLicenseAgent } from '../../data/licenseAdminApi';
import { adminKeys } from '../../data/adminKeys';

const NO_AGENTS: PendingLicenseAgent[] = [];
type Queue = Awaited<ReturnType<typeof getPendingLicenses>>;

const idOf = (a: PendingLicenseAgent) => (typeof a.userId === 'object' ? a.userId._id : a.userId);

/**
 * The licence verification queue (a query), approving or rejecting one
 * agent (the row leaves the queue at once on success), and the error line.
 */
export function usePendingLicenses() {
  const { t } = useTranslation(['admin']);
  const queryClient = useQueryClient();
  const queue = useQuery({ queryKey: adminKeys.licenseQueue(), queryFn: getPendingLicenses });
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadErrorDismissed, setLoadErrorDismissed] = useState(false);

  const removeRow = (userId: string) =>
    queryClient.setQueryData<Queue>(adminKeys.licenseQueue(), (old) =>
      old && { ...old, agents: old.agents.filter((a) => idOf(a) !== userId) });

  const decide = async (userId: string, send: () => Promise<unknown>, failure: string) => {
    setProcessingId(userId);
    try {
      await send();
      removeRow(userId);
    } catch {
      setActionError(failure);
    } finally {
      setProcessingId(null);
    }
  };

  const handleApprove = (userId: string) =>
    decide(userId, () => approveLicense(userId), t('admin:ui.pendingLicenses.failedToApproveLicense', 'Failed to approve license'));

  const handleReject = (userId: string) => {
    const reason = prompt(t('pendingLicenses.rejectReason', 'Enter rejection reason (optional):'));
    return decide(userId, () => rejectLicense(userId, reason || undefined), t('admin:ui.pendingLicenses.failedToRejectLicense', 'Failed to reject license'));
  };

  const loadError = queue.isError && !loadErrorDismissed
    ? t('admin:ui.pendingLicenses.failedToLoadPendingLicenses', 'Failed to load pending licenses')
    : null;

  return {
    agents: queue.data?.agents ?? NO_AGENTS,
    loading: queue.isLoading,
    processingId,
    error: actionError ?? loadError,
    dismissError: () => { setActionError(null); setLoadErrorDismissed(true); },
    handleApprove,
    handleReject,
  };
}
