import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyImageTag } from '@/src/shared/types/models';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { IMAGE_TAG_ICONS } from '@/shared/property/galleryImages';
import type { GalleryNavigation } from './useGalleryNavigation';
import { GalleryThumbnail } from './GalleryThumbnail';

interface Props {
  nav: GalleryNavigation;
  showingPhotos: boolean;
  onSelectCategory: (tag: PropertyImageTag | 'all') => void;
  onBackToPhotos: () => void;
}

/** "Photos" with a pill per category (and All), then the thumbnails, or "Back to photos" in another view. */
export const ThumbnailStrip: React.FC<Props> = ({ nav, showingPhotos, onSelectCategory, onBackToPhotos }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <>
      <div className="flex items-center gap-2 mb-3 overflow-x-auto scrollbar-hide">
        <div className="flex items-center gap-1.5 flex-shrink-0 mr-1">
          <SoftIcon name="photo" className="w-6 h-6" />
          <span className="text-sm font-bold text-neutral-800">{t('property:photos.title', 'Photos')}</span>
        </div>

        {/* All pill */}
        <button
          onClick={() => onSelectCategory('all')}
          className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
            nav.activeCategory === 'all' && showingPhotos
              ? 'bg-primary text-white border-primary'
              : 'bg-neutral-100 text-neutral-600 border-neutral-200 hover:bg-neutral-200'
          }`}
        >
          <SoftIcon name="photo" className="w-4 h-4" />
          {t('property:photos.all', 'All')} {nav.allImages.length}
        </button>

        {/* Per-tag pills */}
        {(Object.keys(nav.categorizedImages) as PropertyImageTag[]).map((tag) => (
          <button
            key={tag}
            onClick={() => onSelectCategory(tag)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-all border ${
              nav.activeCategory === tag && showingPhotos
                ? 'bg-primary text-white border-primary'
                : 'bg-neutral-100 text-neutral-600 border-neutral-200 hover:bg-neutral-200'
            }`}
          >
            <SoftIcon name={IMAGE_TAG_ICONS[tag] ?? IMAGE_TAG_ICONS.other} className="w-5 h-5" />
            {t(`property:photos.categories.${tag}`, { defaultValue: tag.replace('_', ' ') })} {nav.categorizedImages[tag]?.length || 0}
          </button>
        ))}
      </div>

      {/* Thumbnail row — large cards filling card width */}
      {showingPhotos ? (
        <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-4 sm:-mx-5 px-4 sm:px-5 pb-1">
          {nav.images.map((img, index) => (
            <button
              key={img.url}
              onClick={() => nav.goTo(index)}
              className={`relative flex-shrink-0 w-[180px] h-[128px] sm:w-[195px] sm:h-[140px] rounded-xl overflow-hidden bg-neutral-900 transition-all border-2 ${
                index === nav.currentImageIndex
                  ? 'border-primary shadow-lg'
                  : 'border-transparent hover:border-neutral-300'
              }`}
            >
              <GalleryThumbnail
                url={img.url}
                // The strip scrolls horizontally, so lazy thumbnails past the
                // fold pop in as the user drags. The first screenful is cheap
                // enough to fetch up front; the tail stays lazy.
                eager={index < 6}
              />
            </button>
          ))}
          {nav.images.length > 5 && (
            <button
              onClick={nav.next}
              className="flex-shrink-0 w-10 h-[128px] sm:h-[140px] bg-neutral-100 hover:bg-neutral-200 rounded-xl flex items-center justify-center transition-colors"
            >
              <ChevronRightIcon className="w-5 h-5 text-neutral-600" />
            </button>
          )}
        </div>
      ) : (
        <div className="pb-1">
          <button
            onClick={onBackToPhotos}
            className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
          >
            <ChevronLeftIcon className="w-3 h-3" />
            {t('property:gallery.backToPhotos', 'Back to Photos')}
          </button>
        </div>
      )}
    </>
  );
};
