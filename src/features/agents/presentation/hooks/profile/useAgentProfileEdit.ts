import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { updateAgentProfile } from '../../../data/agentApi';
import {
  editFormFrom, editFormProblem, sanitizeEditForm, withListItem, withoutListItem,
  type EditFormData, type EditListField,
} from '../../../domain/agentProfile';

/**
 * The owner's edit dialog: the form (filled from the agent when opened), its
 * checks (each problem is shown as a notification), and saving it.
 */
export function useAgentProfileEdit(agentData: Agent, onSaved: (updated: Partial<Agent>) => void) {
  const { t } = useTranslation(['agents']);
  const { success, error: showError } = useNotification();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [editForm, setEditForm] = useState<EditFormData>(() => editFormFrom(agentData));

  const handleOpenEditModal = () => {
    setEditForm(editFormFrom(agentData));
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    const problem = editFormProblem(editForm);
    if (problem?.kind === 'bioTooLong') {
      await showError(t('common:error', 'Error'), t('profilePage.editModal.bioTooLong', 'Bio must be under 5000 characters'));
      return;
    }
    if (problem?.kind === 'invalidUrl') {
      const field = problem.field === 'website' ? t('profilePage.editModal.website', 'Website') : problem.field;
      await showError(t('common:error', 'Error'), t('profilePage.editModal.invalidUrl', 'Invalid URL for {{field}}. Please include https://', { field }));
      return;
    }
    setIsSavingProfile(true);
    try {
      const updated = await updateAgentProfile(sanitizeEditForm(editForm));
      onSaved(updated);
      setIsEditModalOpen(false);
      await success(
        t('profilePage.editModal.savedTitle', 'Profile Updated'),
        t('profilePage.editModal.savedMessage', 'Your profile has been updated successfully'),
      );
    } catch (err) {
      await showError(
        t('common:error', 'Error'),
        err instanceof Error ? err.message : t('profilePage.editModal.saveFailed', 'Failed to save profile. Please try again.'),
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  return {
    isEditModalOpen, setIsEditModalOpen,
    isSavingProfile,
    editForm, setEditForm,
    handleOpenEditModal,
    handleSaveProfile,
    handleAddArrayItem: (field: EditListField, value: string) => setEditForm(prev => withListItem(prev, field, value)),
    handleRemoveArrayItem: (field: EditListField, index: number) => setEditForm(prev => withoutListItem(prev, field, index)),
  };
}
