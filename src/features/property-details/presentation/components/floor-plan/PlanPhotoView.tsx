import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { PropertyImage } from '@/src/shared/types/models';
import type { PlanPhotos } from './usePlanPhotos';

interface Props {
  currentPhoto: PropertyImage;
  photos: PlanPhotos;
}

/** The Photos tab: the photo over the plan, sliding and swiping between photos, with a counter. */
const PlanPhotoView: React.FC<Props> = ({ currentPhoto, photos }) => {
  const { t } = useTranslation(['property']);
  const reduceMotion = useReducedMotion();
  const { allPhotos, activePhoto, photoDir, showPhoto } = photos;
  return (
    <div className="absolute inset-0 z-40 bg-neutral-950 overflow-hidden select-none">
        {/* Blurred copy of the photo fills the bars; it crossfades too */}
        <AnimatePresence initial={false}>
            <motion.div
                key={currentPhoto.url}
                className="absolute inset-0 scale-125 bg-cover bg-center blur-2xl"
                style={{ backgroundImage: `url("${optimizeImageUrl(currentPhoto.url, { width: 40, quality: 'auto:eco' }) || currentPhoto.url}")` }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.55 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                aria-hidden="true"
            />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" aria-hidden="true" />

        {/* The photo: slides in from the side it comes from, and follows a swipe */}
        <AnimatePresence initial={false} custom={photoDir}>
            <motion.div
                key={currentPhoto.url}
                custom={photoDir}
                className="absolute inset-0 flex items-center justify-center p-0 md:p-6"
                variants={{
                    enter: (dir: number) => (reduceMotion ? { opacity: 0 } : { x: `${dir * 55}%`, opacity: 0, scale: 0.96 }),
                    center: { x: 0, opacity: 1, scale: 1 },
                    exit: (dir: number) => (reduceMotion ? { opacity: 0 } : { x: `${dir * -35}%`, opacity: 0, scale: 0.94 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                    x: { type: 'spring', stiffness: 320, damping: 34, mass: 0.9 },
                    scale: { type: 'spring', stiffness: 320, damping: 34 },
                    opacity: { duration: 0.28, ease: 'easeOut' },
                }}
                drag={allPhotos.length > 1 ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.7}
                dragMomentum={false}
                onDragEnd={photos.onPhotoDragEnd}
                style={{ touchAction: 'pan-y' }}
            >
                <img
                    src={optimizeImageUrl(currentPhoto.url, { width: 1920, quality: 'auto' }) || currentPhoto.url}
                    alt={t('property:floorPlan.viewer.photoAlt', 'Photo {{current}} of {{total}}', { current: activePhoto + 1, total: allPhotos.length })}
                    className="block max-w-full max-h-full w-auto h-auto object-contain md:rounded-lg md:shadow-lg pointer-events-none"
                    draggable={false}
                />
            </motion.div>
        </AnimatePresence>

        {allPhotos.length > 1 && (
            <>
                <button
                    type="button"
                    onClick={() => showPhoto(activePhoto - 1)}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/90 hover:bg-white text-neutral-800 flex items-center justify-center shadow-lg active:scale-90 transition"
                    aria-label={t('property:floorPlan.viewer.prevPhoto', 'Previous photo')}
                >
                    <ChevronLeftIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
                <button
                    type="button"
                    onClick={() => showPhoto(activePhoto + 1)}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/90 hover:bg-white text-neutral-800 flex items-center justify-center shadow-lg active:scale-90 transition"
                    aria-label={t('property:floorPlan.viewer.nextPhoto', 'Next photo')}
                >
                    <ChevronRightIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
            </>
        )}

        {/* Counter + progress */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5">
            <span className="px-3 py-1 rounded-full bg-black/60 text-white text-xs sm:text-sm font-semibold tabular-nums backdrop-blur-md">
                {t('property:floorPlan.viewer.photoCounter', '{{current}} of {{total}}', { current: activePhoto + 1, total: allPhotos.length })}
            </span>
            {allPhotos.length > 1 && (
                <span className="block w-24 h-0.5 rounded-full bg-white/25 overflow-hidden" aria-hidden="true">
                    <span
                        className="block h-full bg-white rounded-full transition-[width] duration-300 ease-out"
                        style={{ width: `${((activePhoto + 1) / allPhotos.length) * 100}%` }}
                    />
                </span>
            )}
        </div>
    </div>
  );
};

export default PlanPhotoView;
