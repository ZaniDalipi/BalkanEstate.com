import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getVillaApprovals, approveVilla, rejectVilla, type VillaApprovalStatus } from '../../data/listingApprovalApi';
import { adminKeys } from '../../data/adminKeys';
import type { VillaRow } from '../../domain/villaApproval';

const NO_VILLAS: VillaRow[] = [];
type Page = Awaited<ReturnType<typeof getVillaApprovals>>;

/**
 * Villas per approval status (a query per tab), and approving or rejecting
 * one: the row leaves at once, then the tab reloads so the count and the
 * rows past the first page come from the server.
 */
export function useVillaApprovals() {
  const { t } = useTranslation(['admin']);
  const queryClient = useQueryClient();
  const [tab, setTabState] = useState<VillaApprovalStatus>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const page = useQuery({ queryKey: adminKeys.villaApprovals(tab), queryFn: () => getVillaApprovals(tab) });

  const villas = page.data?.villas || NO_VILLAS;
  const total = page.data ? page.data.count ?? villas.length : 0;
  const hasMore = Boolean(page.data?.hasMore);
  // As before: a load of the tab shows the spinner, and a failed one says so.
  const loading = page.isFetching;
  const error = actionError ?? (page.isError ? t('admin:villas.loadError', 'Failed to load villa approvals') : null);

  const setTab = (next: VillaApprovalStatus) => {
    setActionError(null);
    setTabState(next);
  };

  const runAction = async (id: string, action: () => Promise<unknown>, errorKey: string, fallback: string) => {
    setProcessingId(id);
    setActionError(null);
    try {
      await action();
      queryClient.setQueryData<Page>(adminKeys.villaApprovals(tab), (old) =>
        old && { ...old, villas: old.villas.filter(v => v._id !== id) });
      await queryClient.invalidateQueries({ queryKey: adminKeys.villaApprovals(tab) });
    } catch {
      setActionError(t(errorKey, fallback));
    } finally {
      setProcessingId(null);
    }
  };

  const handleApprove = (id: string) =>
    runAction(id, () => approveVilla(id), 'admin:villas.approveError', 'Failed to approve villa');

  const handleReject = (id: string) => {
    const reason = window.prompt(t('admin:villas.rejectPrompt', 'Reason for rejection (optional):')) ?? undefined;
    return runAction(id, () => rejectVilla(id, reason || undefined), 'admin:villas.rejectError', 'Failed to reject villa');
  };

  return { tab, setTab, villas, total, hasMore, loading, processingId, error, handleApprove, handleReject };
}
