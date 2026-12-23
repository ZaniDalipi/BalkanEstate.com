import React from 'react';
import { useTranslation } from 'react-i18next';

/** Says the listings could not be loaded, with a way to try again. */
const SearchErrorNotice: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
    const { t } = useTranslation(['search']);
    return (
        <div role="alert" className="mx-4 my-2 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
            <span>{t('search:ui.searchPage.loadFailed', 'We could not load the listings for this search.')}</span>
            <button type="button" onClick={onRetry} className="min-h-[44px] flex-shrink-0 px-2 font-semibold text-primary hover:underline">
                {t('search:ui.searchPage.tryAgain', 'Try again')}
            </button>
        </div>
    );
};

export default SearchErrorNotice;
