import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Agency } from '@/src/shared/types/models';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { getAdminAgencyPage, updateAdminAgency, deleteAdminAgency } from '../../data/agencyAdminApi';
import { adminKeys } from '../../data/adminKeys';
import {
  type AgencyEditForm, EMPTY_AGENCY_EDIT_FORM, agencyEditFormFrom, formatAdminDate, sanitizedAgencyForm,
} from '../../domain/agencyAdminForm';
import { useFlashMessages } from './useFlashMessages';
import { useAgencySubscriptionActions } from './useAgencySubscriptionActions';
export type { AgencyEditForm } from '../../domain/agencyAdminForm';

const NO_AGENCIES: Agency[] = [];
const PAGE_SIZE = 20;

/**
 * The admin agency list: pages of 20 (a query; the last page stays shown
 * while the next loads), the view and edit windows, save and delete (each
 * reloads the list), and the subscription switches.
 */
export function useAgencyManager() {
  const { t } = useTranslation(['admin']);
  const { confirm } = useConfirmation();
  const queryClient = useQueryClient();
  const { error: flashMessage, successMessage, flashError, flashSuccess } = useFlashMessages();

  // View modal
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingAgency, setViewingAgency] = useState<Agency | null>(null);

  // Edit modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [editForm, setEditForm] = useState<AgencyEditForm>(EMPTY_AGENCY_EDIT_FORM);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const list = useQuery({
    queryKey: adminKeys.agenciesList({ page: currentPage, limit: PAGE_SIZE }),
    queryFn: () => getAdminAgencyPage(new URLSearchParams({ page: currentPage.toString(), limit: String(PAGE_SIZE) })),
    placeholderData: keepPreviousData,
  });
  const agencies = list.data?.agencies || NO_AGENCIES;
  const totalPages = list.data?.pagination?.totalPages || 1;
  const totalAgencies = list.data?.pagination?.totalItems || 0;
  // As before: loading while any load of the list runs, and a failed load says so.
  const isLoading = list.isFetching;
  const error = flashMessage ?? (list.isError ? 'Failed to load agencies' : null);

  /** Reloads the agency list (resolves once the shown page is fresh). */
  const fetchAgencies = () => queryClient.invalidateQueries({ queryKey: adminKeys.agencies() });

  const subscriptions = useAgencySubscriptionActions({ reload: fetchAgencies, flashSuccess, flashError });

  const handleViewAgency = (agency: Agency) => {
    setViewingAgency(agency);
    setIsViewModalOpen(true);
  };

  const handleEditAgency = (agency: Agency) => {
    setEditingAgency(agency);
    setEditForm(agencyEditFormFrom(agency));
    setIsEditModalOpen(true);
  };

  const handleUpdateAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgency) return;

    try {
      await updateAdminAgency(editingAgency._id, sanitizedAgencyForm(editForm));

      await fetchAgencies();
      setIsEditModalOpen(false);
      setEditingAgency(null);
      flashSuccess('Agency updated successfully');
    } catch {
      flashError('Failed to update agency');
    }
  };

  const handleDeleteAgency = async (agencyId: string, name: string) => {
    const confirmed = await confirm({
      title: t('admin:agencies.deleteTitle', 'Delete Agency'),
      message: t('admin:agencies.deleteConfirm', { name, defaultValue: `Are you sure you want to delete "${name}"? This will remove the agency and unassign all agents. This action cannot be undone.` }),
      confirmLabel: t('admin:common.delete', 'Delete'),
      cancelLabel: t('admin:common.cancel', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await deleteAdminAgency(agencyId);

      await fetchAgencies();
      flashSuccess('Agency deleted successfully');
    } catch {
      flashError('Failed to delete agency');
    }
  };

  return {
    agencies,
    isLoading,
    error,
    successMessage,
    isViewModalOpen,
    setIsViewModalOpen,
    viewingAgency,
    isEditModalOpen,
    setIsEditModalOpen,
    editingAgency,
    editForm,
    setEditForm,
    currentPage,
    setCurrentPage,
    totalPages,
    totalAgencies,
    handleViewAgency,
    handleEditAgency,
    handleUpdateAgency,
    handleDeleteAgency,
    ...subscriptions,
    formatDate: formatAdminDate,
  };
}
