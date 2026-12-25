import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon, CheckCircleIcon } from '@/src/shared/icons';
import type { Achievement } from '../../../domain/achievement';
import type { AchievementFormState } from './useAchievementForm';
import { AchievementTypePicker } from './AchievementTypePicker';
import { AchievementTextFields } from './AchievementTextFields';
import { AchievementDateFields } from './AchievementDateFields';
import { DocumentUrlField } from './DocumentUrlField';

interface Props {
  form: AchievementFormState;
  editingAchievement: Achievement | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

/** The add/edit dialog: a sheet on phones, centred above. */
export const AchievementFormModal: React.FC<Props> = ({ form, editingAchievement, isSubmitting, onClose, onSubmit }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  const { submitError } = form;
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg max-h-[85vh] sm:max-h-[90vh] overflow-y-auto shadow-lg">
        {/* Modal Header */}
        <div className="sticky top-0 bg-white/90 backdrop-blur-md z-10 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-neutral-100">
          <h3 className="text-lg sm:text-xl font-bold text-neutral-900">
            {editingAchievement
              ? t('common:achievements.editTitle')
              : t('common:achievements.addTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-xl transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-5 sm:p-6 space-y-4 sm:space-y-5">
          <AchievementTypePicker form={form} />

          <AchievementTextFields form={form} />

          <AchievementDateFields form={form} />

          <DocumentUrlField form={form} />

                {/* Submit error */}
                {submitError && (
                  <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700" role="alert">
                    {submitError}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 text-neutral-600 hover:bg-neutral-100 rounded-xl transition-colors text-sm font-medium"
                  >
                    {t('common:cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold shadow-lg "
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        {t('common:saving')}
                      </>
                    ) : (
                      <>
                        <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                        {editingAchievement
                          ? t('common:saveChanges')
                          : t('common:achievements.addButton')}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
  );
};
