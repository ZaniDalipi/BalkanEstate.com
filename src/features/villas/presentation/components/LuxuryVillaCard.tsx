import React, { useState, useCallback, useMemo, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Property } from '@/src/shared/types/models';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useIsSavedHome, useToggleSavedHome } from '@/src/features/saved';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import { shouldOpenInNewTab } from '@/shared/utils/pwa';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { rememberOpenedProperty } from '@/src/features/map';
import { paths } from '@/src/app/router/paths';
import { cardImages } from '../../domain/villaCard';
import { useCardCarousel } from '../hooks/card/useCardCarousel';
import { useCardTilt } from '../hooks/card/useCardTilt';
import VillaBookingModal from './VillaBookingModal';
import CardBorderTrace from './card/CardBorderTrace';
import CardImageLayers from './card/CardImageLayers';
import CardBadges from './card/CardBadges';
import CardViewAndFavourite from './card/CardViewAndFavourite';
import CardGalleryControls from './card/CardGalleryControls';
import CardAmenityChips from './card/CardAmenityChips';
import CardDetails from './card/CardDetails';
import CardBookingCta from './card/CardBookingCta';
import { dialogActions } from '@/src/app/store/dialogsStore';

interface LuxuryVillaCardProps {
    property: Property;
    priority?: boolean;
}

// Inner controls stop click bubbling; without the same guard on keydown a
// keyboard Enter on the heart/arrows also triggered the card's navigation.
const stopKeys = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
};

const LuxuryVillaCard: React.FC<LuxuryVillaCardProps> = memo(({ property, priority }) => {
    const { t } = useTranslation(['villas', 'property', 'rental', 'common']);
    const { state } = useAppContext();
    const toggleSavedHome = useToggleSavedHome();
    const isFavorited = useIsSavedHome(property.id);
    const [bookingOpen, setBookingOpen] = useState(false);
    const { imageUrl, images } = property;
    const allImages = useMemo(() => cardImages({ imageUrl, images }), [imageUrl, images]);
    const carousel = useCardCarousel(property.id, allImages.length);
    const { swipedRef } = carousel;
    const tilt = useCardTilt();

    // Always at least one layer so the card renders PropertyImage's placeholder
    // state rather than an empty black box when a listing has no photo.
    const layers: (string | undefined)[] = allImages.length ? allImages : [property.imageUrl];

    const openBooking = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        setBookingOpen(true);
    }, []);

    const handleClick = useCallback(() => {
        if (swipedRef.current) return;
        const path = paths.property(generatePropertySlug(property));
        if (shouldOpenInNewTab()) {
            window.open(localizePath(path), '_blank', 'noopener,noreferrer');
        } else {
            rememberOpenedProperty(property.id);
            navigate(path, { state: { property: property } });
        }
    }, [property, swipedRef]);

    const handleFav = useCallback(async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!state.isAuthenticated) {
            dialogActions.openAuth();
        } else {
            await toggleSavedHome(property);
        }
    }, [state.isAuthenticated, toggleSavedHome, property]);

    const isSold    = property.status === 'sold';
    const isRented  = property.status === 'rented';
    const isForRent = property.listingType !== 'sale';
    const gradId    = `vbg_${String(property.id || '').slice(-8)}`;
    const title     = property.title || t('villas:card.defaultTitle', 'Luxury Villa');

    return (
        <div
            ref={tilt.cardRef}
            className="luxury-villa-card villa-tilt-card group relative w-full rounded-2xl overflow-hidden cursor-pointer select-none"
            onClick={handleClick}
            onMouseMove={tilt.onMouseMove}
            onMouseLeave={tilt.onMouseLeave}
            {...carousel.touch}
            role="link"
            tabIndex={0}
            aria-label={`${title} — ${property.city}, ${property.country}`}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); } }}
        >
            <CardBorderTrace gradId={gradId} />

            {/* ── Specular highlight follows cursor ── */}
            <div className="villa-specular absolute inset-0 z-40 pointer-events-none rounded-2xl" />

            {/* ── Image hero ──
                villa-img-clip re-clips the media with clip-path: the card's
                own overflow-hidden is not honoured by WebKit for transformed
                descendants, so the parallax layer (and PropertyImage's
                scale-150 blur backdrop) used to spill outside the card. */}
            <div className="villa-img-clip relative w-full aspect-[3/2] overflow-hidden bg-neutral-900">
                <CardImageLayers layers={layers} c={carousel} property={property} priority={priority} dimmed={isSold || isRented} alt={title} />

                {/* Cinematic gradient stack */}
                <div className="absolute inset-0 pointer-events-none"
                     style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.35) 40%, rgba(0,0,0,0.05) 70%, transparent 100%)' }} />
                <div className="absolute inset-0 pointer-events-none"
                     style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, transparent 35%)' }} />

                {/* ── Top row: luxury badge + status + view + fav ── */}
                <div className="absolute top-3 left-3 right-3 flex items-start justify-between z-20">
                    <CardBadges property={property} isForRent={isForRent} isSold={isSold} isRented={isRented} />
                    <CardViewAndFavourite property={property} isForRent={isForRent} isFavorited={isFavorited} onFav={handleFav} stopKeys={stopKeys} />
                </div>

                <CardGalleryControls layers={layers} c={carousel} stopKeys={stopKeys} />
                <CardAmenityChips property={property} />
                <CardDetails property={property} isForRent={isForRent} />
                <CardBookingCta show={!isSold} isForRent={isForRent} onOpen={openBooking} stopKeys={stopKeys} />
            </div>

            {bookingOpen && (
                <VillaBookingModal
                    property={property}
                    isOpen={bookingOpen}
                    onClose={() => setBookingOpen(false)}
                    defaultName={state.currentUser?.name ?? ''}
                    defaultEmail={state.currentUser?.email ?? ''}
                    defaultPhone={state.currentUser?.phone ?? ''}
                />
            )}
        </div>
    );
});

LuxuryVillaCard.displayName = 'LuxuryVillaCard';
export default LuxuryVillaCard;
