import React from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, Images } from 'lucide-react';
import { optimizeImageUrl, imageSrcSet } from '@/config/mediaConfig';
import type { PublicUnit } from '../../../../types';
import type { UnitPhoto } from './unitGallery';
import type { UnitViewer } from './useUnitViewer';

interface UnitMediaProps {
  unit: PublicUnit;
  photos: UnitPhoto[];
  onOpen: (viewer: UnitViewer) => void;
}

/** Thumbnails under the lead photo; the last one says how many more there are. */
const THUMBS = 4;

/**
 * The apartment's lead photo, framed and shown whole, with a strip of plain
 * thumbnails under it. The floor plan is not here: it has its own section
 * (UnitFloorPlanCard). Nothing when there is no photo but a plan; a quiet
 * placeholder when there is neither.
 */
export const UnitMedia: React.FC<UnitMediaProps> = ({ unit, photos, onOpen }) => {
  const { t } = useTranslation('developments');
  const hero = photos[0]?.url;

  if (!hero) {
    if (unit.floorplan?.url) return null;
    return (
      <div className="px-4">
        <div className="flex aspect-[3/2] w-full items-center justify-center rounded-[24px] bg-slate-100 text-slate-400">
          <Building2 className="h-12 w-12" aria-hidden="true" />
        </div>
      </div>
    );
  }

  const thumbs = photos.slice(1, THUMBS + 1);
  const more = photos.length - 1 - thumbs.length;

  return (
    <div className="space-y-2 px-4">
      <button
        type="button"
        onClick={() => onOpen({ kind: 'photos', index: 0 })}
        className="group relative block aspect-[3/2] w-full overflow-hidden rounded-[24px] bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={t('explorer.drawer.openGallery', 'Open photos')}
      >
        {/* The whole photo, never cropped; its own colours, blurred, fill the frame around it. */}
        <img src={optimizeImageUrl(hero, { width: 160 })} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-80 blur-2xl" />
        <img src={optimizeImageUrl(hero, { width: 960 })} srcSet={imageSrcSet(hero, [480, 960, 1280]) || undefined} sizes="(min-width: 768px) 460px, 100vw" alt="" className="relative h-full w-full object-contain transition-transform duration-500 group-active:scale-[0.99] motion-reduce:transition-none" />
        {photos.length > 1 && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
            <Images className="h-3.5 w-3.5" aria-hidden="true" />
            {photos.length}
          </span>
        )}
      </button>
      {thumbs.length > 0 && (
        <ul className="grid grid-cols-4 gap-2">
          {thumbs.map((p, i) => {
            const last = i === thumbs.length - 1 && more > 0;
            return (
              <li key={`${p.url}-${i}`}>
                <button
                  type="button"
                  onClick={() => onOpen({ kind: 'photos', index: i + 1 })}
                  aria-label={last ? t('explorer.drawer.allPhotos', { count: photos.length, defaultValue: 'All {{count}} photos' }) : `${t('explorer.drawer.photo', 'Photo')} ${i + 2}`}
                  className="relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <img src={optimizeImageUrl(p.url, { width: 160 })} alt="" loading="lazy" className="h-full w-full object-cover" />
                  {last && (
                    <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-slate-950/50 text-base font-semibold text-white">
                      +{more + 1}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
