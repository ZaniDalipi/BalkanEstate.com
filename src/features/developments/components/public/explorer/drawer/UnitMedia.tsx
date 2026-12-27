import React, { Suspense, lazy, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Building2, LayoutGrid, Images } from 'lucide-react';
import { optimizeImageUrl, imageSrcSet } from '@/config/mediaConfig';
import type { LinkedListing, PublicUnit } from '../../../../types';
import { planViewerPhotos, unitPhotos } from './unitGallery';
import { useReopenPhoto } from '@/src/features/property-details/hooks/useReopenPhoto';

const ImageViewerModal = lazy(() => import('@/src/features/property-details/components/ImageViewerModal'));
const FloorPlanViewerModal = lazy(() => import('@/src/features/property-details/components/FloorPlanViewerModal'));

interface UnitMediaProps {
  unit: PublicUnit;
  primaryListing?: LinkedListing;
  onModalChange: (open: boolean) => void;
  /** The showcase beside the details already shows the plan or photos (desktop): no hero picture here. */
  heroBeside?: boolean;
}

/**
 * Hero photo + thumbnails and a floor-plan button, opening the platform's own
 * ImageViewerModal / FloorPlanViewerModal (portalled so the drawer's transform
 * can't trap their fixed positioning).
 */
export const UnitMedia: React.FC<UnitMediaProps> = ({ unit, primaryListing, onModalChange, heroBeside }) => {
  const { t } = useTranslation('developments');
  const all = unitPhotos(unit, primaryListing);
  const photos = all.map((p) => p.url);
  const [viewer, setViewer] = useState<{ kind: 'photos'; index: number } | { kind: 'plan' } | null>(null);
  const open = (v: NonNullable<typeof viewer>) => {
    setViewer(v);
    onModalChange(true);
  };
  // Back from Google/Apple sign-in: the photo they wanted to reimagine or send, open again.
  useReopenPhoto(photos, (index) => open({ kind: 'photos', index }));
  const close = () => {
    setViewer(null);
    onModalChange(false);
  };
  const hero = heroBeside ? undefined : photos[0] ?? unit.floorplan?.url;
  // Beside the showcase the photos are already on show there: only the plan viewer stays here.
  const thumbs = heroBeside ? [] : photos.slice(1, 6);

  return (
    <div>
      {hero ? (
        <div className="px-4">
          <button
            type="button"
            onClick={() => (photos.length ? open({ kind: 'photos', index: 0 }) : open({ kind: 'plan' }))}
            className="group relative block aspect-[3/2] w-full overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-900/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={t('explorer.drawer.openGallery', 'Open photos')}
          >
            {/* The whole photo, never cropped; its own colours, blurred, fill the frame around it. */}
            <img src={optimizeImageUrl(hero, { width: 160 })} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-80 blur-2xl" />
            <img src={optimizeImageUrl(hero, { width: 960 })} srcSet={imageSrcSet(hero, [480, 960, 1280]) || undefined} sizes="(min-width: 768px) 460px, 100vw" alt="" className="relative h-full w-full object-contain transition-transform duration-500 group-active:scale-[0.99] motion-reduce:transition-none" />
            {photos.length > 1 && (
              <span className="thumb-glass thumb-glass--clear absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white">
                <Images className="h-3.5 w-3.5" aria-hidden="true" />
                {photos.length}
              </span>
            )}
          </button>
        </div>
      ) : heroBeside ? null : (
        <div className="px-4">
          <div className="flex aspect-[3/2] w-full items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Building2 className="h-12 w-12" aria-hidden="true" />
          </div>
        </div>
      )}
      {(thumbs.length > 0 || unit.floorplan?.url) && (
        <div className="-mb-5 flex gap-2 overflow-x-auto px-4 pb-6 pt-3">
          {/* A scrolling row clips what spills out of it: room below for the pills' shadow (it reaches ~18px), taken back with the negative margin. */}
          {thumbs.map((url, i) => (
            <button key={url} type="button" onClick={() => open({ kind: 'photos', index: i + 1 })} className="shrink-0 overflow-hidden rounded-2xl ring-1 ring-slate-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={`${t('explorer.drawer.photo', 'Photo')} ${i + 2}`}>
              <img src={optimizeImageUrl(url, { width: 160 })} alt="" className="h-14 w-20 object-cover" loading="lazy" />
            </button>
          ))}
          {!heroBeside && photos.length > 6 && (
            <button type="button" onClick={() => open({ kind: 'photos', index: 0 })} aria-label={t('explorer.drawer.allPhotos', { count: photos.length, defaultValue: 'All {{count}} photos' })} className="thumb-glass relative inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-semibold text-slate-800">
              <Images className="h-4 w-4" aria-hidden="true" />+{photos.length - 6}
            </button>
          )}
          {unit.floorplan?.url && (
            <button type="button" onClick={() => open({ kind: 'plan' })} className="thumb-glass relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-slate-900 transition-transform active:scale-[0.97] hover:text-primary motion-reduce:transition-none">
              <LayoutGrid className="h-4 w-4 text-primary" aria-hidden="true" />
              {t('explorer.drawer.floorplan', 'Floor plan')}
            </button>
          )}
          {/* Safari drops a scrolling row's end padding: keep the last pill clear of the edge. */}
          <span aria-hidden="true" className="w-2 shrink-0" />
        </div>
      )}
      {viewer &&
        createPortal(
          <Suspense fallback={null}>
            {viewer.kind === 'photos' ? (
              <ImageViewerModal images={photos.map((url) => ({ url, tag: 'other' }))} startIndex={viewer.index} onClose={close} propertyId={unit.primaryListingId} />
            ) : (
              <FloorPlanViewerModal floors={unit.floorplans?.length ? unit.floorplans : [{ url: unit.floorplan!.url, label: t('explorer.drawer.floorplan', 'Floor plan') }]} photos={planViewerPhotos(all)} onClose={close} title={`${t('explorer.apt', 'Apt')} ${unit.unitNumber}`} />
            )}
          </Suspense>,
          document.body
        )}
    </div>
  );
};
