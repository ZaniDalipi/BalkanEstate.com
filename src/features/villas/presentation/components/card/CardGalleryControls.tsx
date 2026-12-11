import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CardCarousel } from '../../hooks/card/useCardCarousel';

interface Props { layers: unknown[]; c: CardCarousel; stopKeys: (e: React.KeyboardEvent) => void }

/** One dot per reachable image, and the previous/next arrows. */
const CardGalleryControls: React.FC<Props> = (props) => {
    const { layers, c, stopKeys } = props;
    const { t } = useTranslation(['villas', 'property']);
    return (
        <>
        {/* Image dots — one per reachable image.
            The dot is a child span rather than the button box itself:
            index.html gives every <button> a 44px min-height on coarse
            pointers, which stretched the bare dots into tall white bars
            on phones. .villa-dots (see VillaSearchPage) sizes the hit
            box back down; the span keeps the dot the size it looks. */}
        {layers.length > 1 && (
            <div className="villa-dots absolute top-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1 z-20">
                {layers.map((_, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); c.setImgIndex(i); }}
                        className="h-6 px-1 flex items-center justify-center focus-visible:outline-none"
                        onKeyDown={stopKeys}
                        aria-label={t('villas:card.goToImage', 'Go to image {{n}}', { n: i + 1 })}
                        aria-current={i === c.imgIndex}
                    >
                        <span
                            className={`block h-1.5 rounded-full transition-all duration-300 ease-out ${
                                i === c.imgIndex
                                    ? 'w-5 bg-white shadow-sm'
                                    : 'w-1.5 bg-white/45 hover:bg-white/75'
                            }`}
                        />
                    </button>
                ))}
            </div>
        )}

        {/* Arrow nav. Revealed on hover for pointer devices; touch has no
            hover, so villa-nav-arrow (see VillaSearchPage) keeps them
            permanently visible and thumb-sized there — otherwise a phone
            was left with only the dots and a swipe to move through the
            gallery, and the arrows sat invisible over the image eating
            taps meant for the card. */}
        {layers.length > 1 && (
            <>
                <button type="button" onClick={c.prevImg}
                    className="villa-nav-arrow villa-nav-arrow-prev absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
                    onKeyDown={stopKeys}
                    aria-label={t('property:imageViewer.previous', 'Previous image')}>
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <button type="button" onClick={c.nextImg}
                    className="villa-nav-arrow villa-nav-arrow-next absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
                    onKeyDown={stopKeys}
                    aria-label={t('property:imageViewer.next', 'Next image')}>
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </>
        )}
        </>
    );
};

export default CardGalleryControls;
