import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
    onClose: () => void;
    onSaveProfile: (e: React.FormEvent | React.MouseEvent) => void;
    isSavingProfile: boolean;
}

/** Cancel and Save changes (a spinner while saving). */
const EditModalFooter: React.FC<Props> = ({ onClose, onSaveProfile, isSavingProfile }) => {
    const { t } = useTranslation(['agents']);
    return (
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 sm:px-6 py-4 flex gap-3 flex-shrink-0">
            <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm"
            >
                {t('profilePage.editModal.cancel')}
            </button>
            <button
                type="button"
                onClick={onSaveProfile}
                disabled={isSavingProfile}
                className="flex-1 px-4 py-3 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm shadow-sm"
            >
                {isSavingProfile ? (
                    <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        {t('profilePage.editModal.saving')}
                    </>
                ) : (
                    t('profilePage.editModal.saveChanges')
                )}
            </button>
        </div>
    );
};

export default EditModalFooter;
