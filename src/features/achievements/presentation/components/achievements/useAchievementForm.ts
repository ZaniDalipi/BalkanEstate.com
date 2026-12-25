import React, { useState } from 'react';
import type { Achievement } from '../../../domain/achievement';
import {
  achievementToForm, EMPTY_ACHIEVEMENT_FORM, formToAchievementInput, validateAchievementForm,
  type AchievementFormData, type ValidationErrors,
} from '../../../domain/achievementForm';

interface Handlers {
  onAdd?: (achievement: Omit<Achievement, 'id' | 'createdAt' | 'isVerified'>) => Promise<void>;
  onEdit?: (id: string, achievement: Partial<Achievement>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

/** The dialog's fields, their messages and the submit error, as the field components use them. */
export interface AchievementFormState {
  formData: AchievementFormData;
  setFormData: React.Dispatch<React.SetStateAction<AchievementFormData>>;
  errors: ValidationErrors;
  setErrors: React.Dispatch<React.SetStateAction<ValidationErrors>>;
  submitError: string | null;
  setSubmitError: React.Dispatch<React.SetStateAction<string | null>>;
}

/**
 * The add/edit dialog: open empty or filled from a medal, check and send the
 * form (closing on success, the error shown otherwise), and delete a medal
 * with a busy state (a failed delete leaves it in the list).
 */
export function useAchievementForm({ onAdd, onEdit, onDelete }: Handlers) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState<Achievement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState<AchievementFormData>({ ...EMPTY_ACHIEVEMENT_FORM });

  const resetForm = () => {
    setFormData({ ...EMPTY_ACHIEVEMENT_FORM });
      setEditingAchievement(null);
      setErrors({});
      setSubmitError(null);
    };

    const handleOpenAddModal = () => {
      resetForm();
      setShowAddModal(true);
    };

  const handleOpenEditModal = (achievement: Achievement) => {
    setFormData(achievementToForm(achievement));
      setEditingAchievement(achievement);
      setErrors({});
      setSubmitError(null);
      setShowAddModal(true);
    };

    const handleCloseModal = () => {
      setShowAddModal(false);
      resetForm();
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const validationErrors = validateAchievementForm(formData);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      setIsSubmitting(true);
      setSubmitError(null);
      try {
      const achievementData = formToAchievementInput(formData);

        if (editingAchievement && onEdit) {
          await onEdit(editingAchievement.id, achievementData);
        } else if (onAdd) {
          await onAdd(achievementData);
        }

        handleCloseModal();
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    };

    const handleDelete = async (id: string) => {
      if (!onDelete) return;

      setDeletingId(id);
      try {
        await onDelete(id);
      } catch {
        // The delete failed: the item stays in the list, as before.
      } finally {
        setDeletingId(null);
      }
    };

  const form: AchievementFormState = { formData, setFormData, errors, setErrors, submitError, setSubmitError };
  return {
    form, showAddModal, editingAchievement, isSubmitting, deletingId,
    handleOpenAddModal, handleOpenEditModal, handleCloseModal, handleSubmit, handleDelete,
  };
}
