import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { PLACER_ICON_BUTTON, PLACER_NS } from './placerStyles';

interface PlacerHeaderProps {
    placed: number;
    total: number;
    onCancel: () => void;
    onSave: () => void;
}

/** Close, title with instructions, progress and Save. */
const PlacerHeader: React.FC<PlacerHeaderProps> = ({ placed, total, onCancel, onSave }) => {
    const { t } = useTranslation(PLACER_NS);
    return (
        <header className="flex-shrink-0 flex items-center gap-3 h-14 px-3 sm:px-5 border-b border-white/10">
            <button type="button" onClick={onCancel} className={PLACER_ICON_BUTTON} aria-label={t('common:cancel', 'Cancel')}>
                <XMarkIcon className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
                <h2 id="photo-spots-title" className="text-sm sm:text-base font-semibold truncate">
                    {t('seller:createListing.photoSpots.title', 'Place photos on the floor plan')}
                </h2>
                <p className="hidden lg:block text-xs text-white/50 truncate">
                    {t('seller:createListing.photoSpots.instructions', 'Pick a photo, tap where it was taken and drag towards what it shows. Drag a camera to move it, or its handle to turn it.')}
                </p>
            </div>
            <span className="hidden sm:inline-flex items-center h-7 px-2.5 rounded-full bg-white/10 text-xs text-white/80 tabular-nums">
                {t('seller:createListing.photoSpots.progress', '{{placed}} of {{total}} placed', { placed, total })}
            </span>
            <button
                type="button"
                onClick={onSave}
                className="h-9 px-4 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 transition-colors"
            >
                {t('common:save', 'Save')}
            </button>
        </header>
    );
};

export default PlacerHeader;
