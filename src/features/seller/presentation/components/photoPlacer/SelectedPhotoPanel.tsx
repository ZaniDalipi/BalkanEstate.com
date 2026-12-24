import React from 'react';
import { useTranslation } from 'react-i18next';
import { spotFloor } from '@/shared/utils/floorplans';
import { ArrowUturnLeftIcon, ArrowUturnRightIcon, TrashIcon, CheckIcon } from '@/src/shared/icons';
import type { PhotoSpotsState } from '../../hooks/photoPlacer/usePhotoSpots';
import { PLACER_ICON_BUTTON, PLACER_NS, photoSrc } from './placerStyles';

interface SelectedPhotoPanelProps {
    floors: { label: string }[];
    photoUrl: string;
    state: PhotoSpotsState;
}

/** The selected photo, where it stands, a hint, and turn / remove. */
const SelectedPhotoPanel: React.FC<SelectedPhotoPanelProps> = ({ floors, photoUrl, state }) => {
    const { t } = useTranslation(PLACER_NS);
    const { selected, selectedSpot, spots, rotate, removeSelected } = state;
    const placedElsewhere = spots[selected];
    const photoLabel = t('seller:createListing.photoSpots.photoN', 'Photo {{n}}', { n: selected + 1 });
    const turnLeft = t('seller:createListing.photoSpots.turnLeft', 'Turn left');
    const turnRight = t('seller:createListing.photoSpots.turnRight', 'Turn right');
    const remove = t('seller:createListing.photoSpots.remove', 'Remove');

    const badge = selectedSpot
        ? t('seller:createListing.photoSpots.placed', 'On the plan')
        : placedElsewhere
            ? t('seller:createListing.photoSpots.onFloor', 'On {{floor}}', { floor: floors[spotFloor(placedElsewhere)]?.label ?? '' })
            : t('seller:createListing.photoSpots.notPlaced', 'Not placed yet');
    const statusText = selectedSpot
        ? t('seller:createListing.photoSpots.placedHint', 'Drag the camera to move it, or the handle to turn it.')
        : t('seller:createListing.photoSpots.placeHint', 'Tap the plan where this photo was taken, then drag to aim.');

    return (
        <div className="flex md:flex-col gap-3 p-3 md:p-4">
            <img
                src={photoSrc(photoUrl, 800)}
                alt={photoLabel}
                className="w-24 h-[72px] md:w-full md:h-auto md:aspect-[4/3] md:max-h-[34vh] object-cover md:object-contain rounded-lg bg-neutral-800 flex-shrink-0"
            />
            <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold whitespace-nowrap">{photoLabel}</span>
                    <span className={`inline-flex items-center gap-1 h-5 px-2 rounded-full text-[11px] font-medium whitespace-nowrap ${selectedSpot ? 'bg-blue-600/20 text-blue-300' : 'bg-white/10 text-white/60'}`}>
                        {selectedSpot && <CheckIcon className="w-3 h-3" />}
                        {badge}
                    </span>
                </div>
                <p className="text-xs text-white/55 leading-snug line-clamp-2">{statusText}</p>
                <div className="flex items-center gap-1 -ml-1.5">
                    <button type="button" disabled={!selectedSpot} onClick={() => rotate(-1)} className={PLACER_ICON_BUTTON}
                        aria-label={turnLeft} title={turnLeft}>
                        <ArrowUturnLeftIcon className="w-4 h-4" />
                    </button>
                    <button type="button" disabled={!selectedSpot} onClick={() => rotate(1)} className={PLACER_ICON_BUTTON}
                        aria-label={turnRight} title={turnRight}>
                        <ArrowUturnRightIcon className="w-4 h-4" />
                    </button>
                    <button type="button" disabled={!selectedSpot} onClick={removeSelected}
                        className={`${PLACER_ICON_BUTTON} !text-red-300 hover:!bg-red-500/15`}
                        aria-label={remove} title={remove}>
                        <TrashIcon className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SelectedPhotoPanel;
