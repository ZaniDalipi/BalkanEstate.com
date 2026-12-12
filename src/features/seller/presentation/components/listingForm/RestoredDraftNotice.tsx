/** Tells the seller an unfinished listing was restored, and lets them drop it. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { LISTING_NS } from './listingFormState';

const RestoredDraftNotice: React.FC<{ expiresAt: number; onDiscard: () => void }> = ({ expiresAt, onDiscard }) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 text-sm" role="status">
            <p className="flex-1 text-amber-900">
                <span className="font-semibold">{t('seller:draft.restoredTitle', 'We restored your unfinished listing.')}</span>{' '}
                {t('seller:draft.restoredMessage', 'It is kept on this device until {{date}}.', {
                    date: new Date(expiresAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
                })}
            </p>
            <button
                type="button"
                onClick={onDiscard}
                className="self-start sm:self-auto px-4 py-2 border border-amber-300 text-amber-900 font-semibold rounded-lg hover:bg-amber-100"
            >
                {t('seller:draft.startOver', 'Discard and start over')}
            </button>
        </div>
    );
};

export default RestoredDraftNotice;
