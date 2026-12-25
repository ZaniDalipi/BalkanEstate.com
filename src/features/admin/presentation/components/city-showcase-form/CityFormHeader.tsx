import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';

/** The window title (add or edit) and its close button. */
const CityFormHeader: React.FC<{ isEditing: boolean; onCancel: () => void }> = ({ isEditing, onCancel }) => {
    const { t } = useTranslation(['admin']);
    return (
        <div className="flex items-center justify-between border-b border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900">
                {isEditing
                    ? t('admin:cityShowcase.editTitle', 'Edit city')
                    : t('admin:cityShowcase.addTitle', 'Add city')}
            </h2>
            <button
                type="button"
                onClick={onCancel}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label={t('admin:cityShowcase.cancel', 'Cancel')}
            >
                <XMarkIcon className="h-5 w-5" />
            </button>
        </div>
    );
};

export default CityFormHeader;
