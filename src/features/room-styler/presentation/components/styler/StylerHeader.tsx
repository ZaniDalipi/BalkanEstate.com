import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';

/** The dialog's title and close button, clear of the notch. */
const StylerHeader: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useTranslation(['property']);
    return (
        <div
            className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 px-4 py-3 sm:px-5"
            style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        >
            <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-neutral-900 dark:text-white sm:text-lg">
                    {t('property:roomStyler.title', 'Reimagine this room')}
                </h2>
                <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                    {t('property:roomStyler.subtitle', 'See this room in a different interior design style')}
                </p>
            </div>
            <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                aria-label={t('property:roomStyler.close', 'Close')}
            >
                <XMarkIcon className="h-6 w-6" />
            </button>
        </div>
    );
};

export default StylerHeader;
