/** An unfinished new listing kept on this device (see listingDraftStorage), to continue or discard. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

export interface LocalDraft {
    kind: 'sale' | 'rent';
    title?: string;
    expiresAt: number;
}

export const LocalDraftNotice: React.FC<{ draft: LocalDraft; onDiscard: (kind: 'sale' | 'rent') => void }> = ({ draft, onDiscard }) => {
    const { t } = useTranslation('seller');
    return (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 text-sm">
            <div className="flex-1 text-amber-900">
                <p className="font-semibold">
                    {draft.kind === 'rent'
                        ? t('seller:draft.unfinishedRental', 'Unfinished rental listing')
                        : t('seller:draft.unfinishedSale', 'Unfinished sale listing')}
                    {draft.title && `: ${draft.title}`}
                </p>
                <p className="text-amber-800/80">
                    {t('seller:draft.keptUntil', 'Saved as a draft on this device until {{date}}.', {
                        date: new Date(draft.expiresAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
                    })}
                </p>
            </div>
            <div className="flex gap-2">
                <button
                    onClick={() => navigate(draft.kind === 'rent' ? paths.createRental() : paths.createListing())}
                    className="px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark"
                >
                    {t('seller:draft.continue', 'Continue')}
                </button>
                <button onClick={() => onDiscard(draft.kind)} className="px-4 py-2 border border-amber-300 text-amber-900 font-semibold rounded-lg hover:bg-amber-100">
                    {t('seller:draft.discard', 'Discard')}
                </button>
            </div>
        </div>
    );
};
