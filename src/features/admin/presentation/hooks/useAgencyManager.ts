import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Agency } from '@/src/shared/types/models';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { getAdminAgencyPage, updateAdminAgency, deleteAdminAgency } from '../../data/agencyAdminApi';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';
import {
  type AgencyEditForm, EMPTY_AGENCY_EDIT_FORM, agencyEditFormFrom, formatAdminDate, sanitizedAgencyForm,
} from '../../domain/agencyAdminForm';
import { useFlashMessages } from './useFlashMessages';
import { useAgencySubscriptionActions } from './useAgencySubscriptionActions';
export type { AgencyEditForm } from '../../domain/agencyAdminForm';

/**
 * The admin agency list: pages of 20 (loaded in an effect), the view and
 * edit windows, save and delete (each reloads the page), and the
 * subscription switches.
 */
export function useAgencyManager() {
  const { t } = useTranslation(['admin']);
  const { confirm } = useConfirmation();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { error, setError, successMessage, flashError, flashSuccess } = useFlashMessages();

  // View modal
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingAgency, setViewingAgency] = useState<Agency | null>(null);

  // Edit modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [editForm, setEditForm] = useState<AgencyEditForm>(EMPTY_AGENCY_EDIT_FORM);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAgencies, setTotalAgencies] = useState(0);

  const fetchAgencies = async () => {
    try {
      setIsLoading(true);

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
      });

      const data = await getAdminAgencyPage(params);
      setAgencies(data.agencies || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalAgencies(data.pagination?.totalItems || 0);
    } catch {
      setError('Failed to load agencies');
    } finally {
      setIsLoading(false);
    }
  };

  const load = useLatestRef(() => {
    fetchAgencies();
  });
  useEffect(() => {
    load.current();
  }, [currentPage, load]);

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
