import React from 'react';
import { useTranslation } from 'react-i18next';
import type { RoomStyleUsage } from '../../../domain/roomStyler';
import type { RestyleStatus } from '../../hooks/useRoomRestyle';

interface StylerFooterProps {
    usage?: RoomStyleUsage;
    isUnlimited: boolean;
    status: RestyleStatus;
    resultUrl: string | null;
    handleDownload: () => void;
    handleGenerate: () => void;
    generateDisabled: boolean;
}

/** Restyles left, the download of a result and the generate button. */
const StylerFooter: React.FC<StylerFooterProps> = ({
    usage, isUnlimited, status, resultUrl, handleDownload, handleGenerate, generateDisabled,
}) => {
    const { t } = useTranslation(['property']);
    return (
        <div
            className="flex-shrink-0 border-t border-neutral-200 dark:border-neutral-800 px-4 py-3 sm:px-5"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="text-center text-xs text-neutral-500 dark:text-neutral-400 sm:text-left">
                    {isUnlimited
                        ? t('property:roomStyler.unlimitedNote', 'Unlimited restyles on your plan')
                        : usage
                            ? t('property:roomStyler.remainingNote', '{{remaining}} left this month', { remaining: Math.max(0, usage.remaining) })
                            : ''}
                </span>
                <div className="flex items-center gap-2">
                    {status === 'done' && resultUrl && (
                        <button
                            type="button"
                            onClick={handleDownload}
                            className="flex-1 whitespace-nowrap rounded-lg border border-neutral-300 px-4 py-2.5 text-center text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800 sm:flex-none"
                        >
                            {t('property:roomStyler.download', 'Download HD')}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={generateDisabled}
                        className="flex-1 whitespace-nowrap rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                    >
                        {status === 'loading'
                            ? t('property:roomStyler.generating2', 'Generating…')
                            : status === 'done'
                                ? t('property:roomStyler.tryAnother', 'Try another style')
                                : t('property:roomStyler.generate', 'Generate')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StylerFooter;
