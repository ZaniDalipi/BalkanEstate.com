import React from 'react';
import { useTranslation } from 'react-i18next';
import type { RestyleStatus } from '../../hooks/useRoomRestyle';

interface StylerNoticesProps {
    status: RestyleStatus;
    errorMsg: string | null;
    showUpgrade: boolean;
    goToPricing: () => void;
}

/** The AI-staging disclaimer, then either a plain error or the limit-reached upgrade offer. */
const StylerNotices: React.FC<StylerNoticesProps> = ({ status, errorMsg, showUpgrade, goToPricing }) => {
    const { t } = useTranslation(['property']);
    return (
        <>
            {/* Disclaimer — generated images are AI staging, not real photos */}
            <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-[11px] leading-snug text-amber-800 dark:text-amber-200">
                <svg className="mt-0.5 h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>
                    {t('property:roomStyler.disclaimer', 'AI-generated staging for demonstration only. These images are not real photos of the property and may include items that are not part of the listing.')}
                </span>
            </div>

            {/* Generic (non-limit) error */}
            {status === 'error' && errorMsg && !showUpgrade && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-700 dark:text-red-300">
                    <p>{errorMsg}</p>
                </div>
            )}

            {/* Limit-reached upsell — proactive when quota is spent */}
            {showUpgrade && (
                <div className="mb-4 rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 to-purple-50 dark:border-violet-900/50 dark:from-violet-950/40 dark:to-purple-950/40 p-4">
                    <p className="text-sm font-semibold text-violet-800 dark:text-violet-200">
                        {t('property:roomStyler.limitTitle', "You've used all your restyles this month")}
                    </p>
                    <p className="mt-1 text-xs text-violet-700 dark:text-violet-300">
                        {t('property:roomStyler.limitMessage', 'Upgrade to Pro Buyer or another plan to keep reimagining rooms — or wait until your quota resets.')}
                    </p>
                    <button
                        type="button"
                        onClick={goToPricing}
                        className="mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90 transition-colors"
                    >
                        {t('property:roomStyler.upgrade', 'View plans')}
                    </button>
                </div>
            )}
        </>
    );
};

export default StylerNotices;
