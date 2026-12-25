import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  showTour: boolean;
  onNavigateTo3DTour?: () => void;
  onView3DMap?: () => void;
  isFavorited: boolean;
  onFavoriteClick?: () => void;
  imageCount: number;
  onPrev: () => void;
  onNext: () => void;
}

/** Over the photos: the 3D tour (after the video) and 3D map badges, the favourite heart and the arrows. */
export const GalleryControls: React.FC<Props> = ({ showTour, onNavigateTo3DTour, onView3DMap, isFavorited, onFavoriteClick, imageCount, onPrev, onNext }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <>
      {(showTour || onView3DMap) && (
        <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-2">
          {showTour && (
            <button
              onClick={(e) => { e.stopPropagation(); onNavigateTo3DTour?.(); }}
              className="flex items-center gap-1.5 bg-primary text-white text-xs font-semibold rounded-full px-3 py-1.5 shadow-lg active:scale-95 transition-all  hover:animate-none"
            >
              <SoftIcon name="tour360" className="w-5 h-5 flex-shrink-0" />
              <span>{t('property:gallery.enter3DTour', 'Enter 3D Tour')}</span>
            </button>
          )}
          {onView3DMap && (
            <button
              onClick={(e) => { e.stopPropagation(); onView3DMap(); }}
              aria-label={t('property:gallery.view3DMap', '3D Location Map')}
              className="flex items-center gap-1.5 whitespace-nowrap bg-primary text-white text-xs font-semibold rounded-full px-3 py-1.5 shadow-lg active:scale-95 transition-all"
            >
              <SoftIcon name="cube" className="w-5 h-5 flex-shrink-0" />
              <span>{t('property:gallery.view3DMap', '3D Location Map')}</span>
            </button>
          )}
        </div>
      )}

      {onFavoriteClick && (
        <motion.button
          onClick={(e) => { e.stopPropagation(); onFavoriteClick(); }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full shadow-md flex items-center justify-center"
          aria-label={isFavorited ? t('property:actions.removeFavorite', 'Remove from favorites') : t('property:actions.addFavorite', 'Add to favorites')}
        >
          <svg
            className={`w-5 h-5 transition-colors ${isFavorited ? 'text-red-500 fill-current' : 'text-neutral-600'}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </motion.button>
      )}

      {imageCount > 1 && (
        <>
          <motion.button
            onClick={(e) => { e.stopPropagation(); onPrev(); }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 bg-white/90 backdrop-blur-sm rounded-full shadow-lg flex items-center justify-center"
            aria-label={t('property:gallery.prevImage', 'Previous image')}
          >
            <ChevronLeftIcon className="w-5 h-5 text-neutral-800" />
          </motion.button>
          <motion.button
            onClick={(e) => { e.stopPropagation(); onNext(); }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 bg-white/90 backdrop-blur-sm rounded-full shadow-lg flex items-center justify-center"
            aria-label={t('property:gallery.nextImage', 'Next image')}
          >
            <ChevronRightIcon className="w-5 h-5 text-neutral-800" />
          </motion.button>
        </>
      )}
    </>
  );
};
