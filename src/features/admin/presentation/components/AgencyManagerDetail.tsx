import React from 'react';
import type { Agency } from '@/src/shared/types/models';
import type { AgencyEditForm } from '../hooks/useAgencyManager';
import AgencyViewModal from './agency-detail/AgencyViewModal';
import AgencyEditModal from './agency-detail/AgencyEditModal';

interface AgencyManagerDetailProps {
  // View modal
  isViewModalOpen: boolean;
  setIsViewModalOpen: (open: boolean) => void;
  viewingAgency: Agency | null;
  // Edit modal
  isEditModalOpen: boolean;
  setIsEditModalOpen: (open: boolean) => void;
  editingAgency: Agency | null;
  editForm: AgencyEditForm;
  setEditForm: React.Dispatch<React.SetStateAction<AgencyEditForm>>;
  handleUpdateAgency: (e: React.FormEvent) => void;
  // Subscription actions
  handleActivateSubscription: (agencyId: string, agencyName: string) => void;
  handleDeactivateSubscription: (agencyId: string, agencyName: string) => void;
  subscriptionLoading: string | null;
  formatDate: (dateString: string) => string;
}

const AgencyManagerDetail: React.FC<AgencyManagerDetailProps> = ({
  isViewModalOpen,
  setIsViewModalOpen,
  viewingAgency,
  isEditModalOpen,
  setIsEditModalOpen,
  editingAgency,
  editForm,
  setEditForm,
  handleUpdateAgency,
  handleActivateSubscription,
  handleDeactivateSubscription,
  subscriptionLoading,
  formatDate,
}) => {
  return (
    <>
      {isViewModalOpen && viewingAgency && (
        <AgencyViewModal
          viewingAgency={viewingAgency}
          setIsViewModalOpen={setIsViewModalOpen}
          handleActivateSubscription={handleActivateSubscription}
          handleDeactivateSubscription={handleDeactivateSubscription}
          subscriptionLoading={subscriptionLoading}
          formatDate={formatDate}
        />
      )}
      {isEditModalOpen && editingAgency && (
        <AgencyEditModal
          setIsEditModalOpen={setIsEditModalOpen}
          editForm={editForm}
          setEditForm={setEditForm}
          handleUpdateAgency={handleUpdateAgency}
        />
      )}
    </>
  );
};

export default AgencyManagerDetail;
