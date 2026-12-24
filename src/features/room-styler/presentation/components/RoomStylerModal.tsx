import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { useAppContext } from '@/src/app/providers/AppContext';
import { UsageMeter } from '@/src/shared/components/ui';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { isLimitMessage, isQuotaExhausted, isUnlimited } from '../../domain/roomStyler';
import type { PhotoOwner } from '../../domain/photoOwner';
import { useImageAspect } from '../hooks/useImageAspect';
import { useRoomStylerUsage } from '../hooks/useRoomStylerUsage';
import { useRoomRestyle } from '../hooks/useRoomRestyle';
import StylerHeader from './styler/StylerHeader';
import StylerStage from './styler/StylerStage';
import StylerNotices from './styler/StylerNotices';
import StylePicker from './styler/StylePicker';
import StylerFooter from './styler/StylerFooter';

interface RoomStylerModalProps {
    /** URL of the room photo to restyle: our media CDN, or a feed listing's photo */
    imageUrl: string;
    /** What the photo belongs to; needed for external photos we don't store */
    owner?: PhotoOwner;
    onClose: () => void;
}

/** Restyle a listing photo in an interior or exterior design style, within the visitor's monthly quota. */
const RoomStylerModal: React.FC<RoomStylerModalProps> = ({ imageUrl, owner, onClose }) => {
    const { t } = useTranslation(['property']);
    const { state } = useAppContext();

    // Fetch the user's real quota FIRST so we only show "limit reached" when the
    // account has actually run out — subscribers/agency users see their true limit.
    const { usage, isLoading: usageLoading } = useRoomStylerUsage(state.isAuthenticated);

    // Send a high-res version to the AI for a better result (a media CDN size,
    // or our resizing proxy for a feed photo — the server fetches the source).
    const sourceUrl = optimizeImageUrl(imageUrl, { width: 1600, quality: 'auto' }) || imageUrl;

    // A thumbnail of the same photo, blurred up behind it to fill whatever the
    // picture does not cover — nicer than black bars, and it lets us show the
    // whole photo instead of cropping it to fit the frame.
    const backdropUrl = optimizeImageUrl(imageUrl, { width: 48, quality: 'auto:eco' }) || sourceUrl;

    // The photo's own proportions, so the stage can take its shape.
    const aspect = useImageAspect(sourceUrl);
    const restyle = useRoomRestyle(sourceUrl, owner);
    const { status, errorMsg } = restyle;

    const goToPricing = useCallback(() => {
        onClose();
        navigate(paths.pricing());
    }, [onClose]);

    const isExhausted = isQuotaExhausted(usage);
    const showUpgrade = isExhausted || (status === 'error' && isLimitMessage(errorMsg));

    return (
        <div className="fixed inset-0 z-[6100] flex items-stretch justify-center bg-black/95 backdrop-blur-md p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
            <div className="relative flex h-full w-full max-h-full flex-col overflow-hidden bg-white shadow-lg dark:bg-neutral-900 sm:h-auto sm:max-h-[95vh] sm:max-w-6xl sm:rounded-2xl">
                <StylerHeader onClose={onClose} />

                {/* Body */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
                    {/* Usage meter — reflects the user's real plan */}
                    {state.isAuthenticated && (usageLoading || usage) && (
                        <UsageMeter
                            className="mb-4"
                            label={t('property:roomStyler.meterLabel', 'AI Room Styler')}
                            used={usage?.used ?? 0}
                            limit={usage?.limit ?? 0}
                            remaining={usage?.remaining ?? 0}
                            resetDate={usage?.resetDate}
                            isLoading={usageLoading && !usage}
                        />
                    )}

                    <StylerStage sourceUrl={sourceUrl} backdropUrl={backdropUrl} aspect={aspect} {...restyle} />
                    <StylerNotices status={status} errorMsg={errorMsg} showUpgrade={showUpgrade} goToPricing={goToPricing} />
                    <StylePicker {...restyle} />
                </div>

                <StylerFooter
                    usage={usage}
                    isUnlimited={isUnlimited(usage)}
                    generateDisabled={status === 'loading' || isExhausted}
                    {...restyle}
                />
            </div>
        </div>
    );
};

export default RoomStylerModal;
