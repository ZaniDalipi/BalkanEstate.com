import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Images } from 'lucide-react';
import { imageSrcSet, optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { cn } from '@/src/shared/utils/cn';
import { ResidencePhotoViewer } from '../gallery/ResidencePhotoViewer';
import { ACCENT } from './AccentTitle';
import { Reveal } from './Reveal';
import { SectionIntro } from './SectionIntro';

interface ResidenceGalleryProps {
  /** Cover first, then the gallery (see residencePhotos). */
  photos: string[];
  index: string;
  /** The development, so its external photos can be reimagined. */
  developmentId?: string;
}

/** Tiles shown on wide screens; the last one says how many more there are. */
const TILES = 5;

/** The mosaic for 2, 3, 4 or 5+ photos, so no cell is ever left empty. */
const MOSAIC: Record<number, { grid: string; tiles: string[] }> = {
  2: { grid: 'grid-cols-2 grid-rows-1', tiles: ['', ''] },
  3: { grid: 'grid-cols-3 grid-rows-2', tiles: ['col-span-2 row-span-2', '', ''] },
  4: { grid: 'grid-cols-4 grid-rows-2', tiles: ['col-span-2 row-span-2', 'col-span-2', '', ''] },
  5: { grid: 'grid-cols-4 grid-rows-2', tiles: ['col-span-2 row-span-2', '', '', '', ''] },
};

/**
 * "Gallery": on wide screens a mosaic (one large photo, four small, "+N" on
 * the last); on phones a row to swipe. Every photo opens the full-screen
 * viewer at that photo.
 */
export const ResidenceGallery: React.FC<ResidenceGalleryProps> = ({ photos, index, developmentId }) => {
  const { t } = useTranslation('developments');
  const [open, setOpen] = useState<number | null>(null);
  if (photos.length < 2) return null;
  const extra = photos.length - TILES;
  const mosaic = MOSAIC[Math.min(photos.length, TILES)];
  const label = (i: number) => t('story.gallery.open', { n: i + 1, total: photos.length, defaultValue: 'Open photo {{n}} of {{total}}' });

  return (
    <section id="gallery" aria-labelledby="gallery-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('story.gallery.eyebrow', 'Gallery')}
        title={t('story.gallery.title', { accent: ACCENT, defaultValue: 'See {{accent}}' })}
        accent={t('story.gallery.accent', 'every corner')}
        titleId="gallery-heading"
      />

      {/* Phones: swipe through every photo. */}
      <ul className="-mx-4 mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:hidden">
        {photos.map((url, i) => (
          <li key={url} className="w-[85%] shrink-0 snap-center">
            <button type="button" onClick={() => setOpen(i)} aria-label={label(i)} className="block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <img src={optimizeImageUrl(url, { width: 800 })} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>

      {/* Tablet up: the mosaic. */}
      <Reveal className={cn('mt-12 hidden h-[clamp(420px,52vw,600px)] gap-3 md:grid', mosaic.grid)}>
        {photos.slice(0, TILES).map((url, i) => {
          const more = i === TILES - 1 && extra > 0;
          return (
            <button
              key={url}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={more ? t('gallery.showAll', { n: photos.length, defaultValue: 'Photos ({{n}})' }) : label(i)}
              className={cn('group relative overflow-hidden rounded-2xl bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2', mosaic.tiles[i])}
            >
              <img
                src={optimizeImageUrl(url, { width: i === 0 ? 1280 : 640 })}
                srcSet={imageSrcSet(url, i === 0 ? [800, 1280, 1920] : [480, 800])}
                sizes={i === 0 ? '50vw' : '25vw'}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 ease-out motion-reduce:transition-none"
              />
              {more && (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-950/55 text-white backdrop-blur-[2px]">
                  <Images className="h-6 w-6" aria-hidden="true" />
                  <span className="font-display text-3xl">+{extra + 1}</span>
                </span>
              )}
            </button>
          );
        })}
      </Reveal>

      {open !== null && <ResidencePhotoViewer photos={photos} developmentId={developmentId} start={open} onClose={() => setOpen(null)} />}
    </section>
  );
};
