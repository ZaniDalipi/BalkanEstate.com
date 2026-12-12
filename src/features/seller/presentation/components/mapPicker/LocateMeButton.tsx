/** "Use my location", with a spinner while the browser looks. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

const LocateMeButton: React.FC<{ busy: boolean; onClick: () => void }> = ({ busy, onClick }) => {
    const { t } = useTranslation(['search']);
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={busy}
            className="px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            title={t('search:map.useMyLocation')}
        >
            {busy ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
                <SoftIcon name="pin" className="w-5 h-5" />
            )}
            <span className="hidden sm:inline">{t('search:map.useMyLocation')}</span>
        </button>
    );
};

export default LocateMeButton;
