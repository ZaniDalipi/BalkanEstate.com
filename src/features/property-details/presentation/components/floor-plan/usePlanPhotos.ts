import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PanInfo } from 'framer-motion';
import type { PropertyImage } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';

export type PlanTab = 'photos' | 'plan';

interface Options {
  photos?: PropertyImage[];
  initialPhotoUrl?: string;
  initialTab: PlanTab;
  onPhotoChange?: (url: string) => void;
  containerRef: React.RefObject<HTMLDivElement>;
}

/**
 * The listing's photos in the viewer: which one is showing, the tab, stepping and
 * swiping through them (with the direction they slide), and telling the page.
 * Photos with a floorplanSpot also appear on the plan (Zillow style).
 */
export function usePlanPhotos({ photos, initialPhotoUrl, initialTab, onPhotoChange, containerRef }: Options) {
  const allPhotos = useMemo(() => (photos || []).filter(p => p.url), [photos]);
  const hasPhotos = allPhotos.length > 0;
  const spottedCount = useMemo(() => allPhotos.filter(p => p.floorplanSpot).length, [allPhotos]);
  const [activePhoto, setActivePhoto] = useState(() => {
    const i = initialPhotoUrl ? allPhotos.findIndex(p => p.url === initialPhotoUrl) : -1;
    return i >= 0 ? i : 0;
  });
  const currentPhoto = hasPhotos ? allPhotos[Math.min(activePhoto, allPhotos.length - 1)] : undefined;
  const [tab, setTab] = useState<PlanTab>(() => (hasPhotos && initialTab === 'photos' ? 'photos' : 'plan'));
  // Which way the last photo change went (+1 next, -1 previous), so the
  // photo slides in from the side it is coming from.
  const [photoDir, setPhotoDir] = useState(1);

  const showPhoto = useCallback((index: number) => {
    if (!hasPhotos) return;
    const n = allPhotos.length;
    setPhotoDir(index >= activePhoto ? 1 : -1);
    setActivePhoto(((index % n) + n) % n);
  }, [hasPhotos, allPhotos.length, activePhoto]);

  /** Show a photo picked directly (a square or a mini plan). */
  const selectPhoto = useCallback((index: number) => {
    setPhotoDir(index >= activePhoto ? 1 : -1);
    setActivePhoto(index);
  }, [activePhoto]);

  // A square on the big plan jumps to its photo.
  const jumpToPhoto = useCallback((index: number) => {
    selectPhoto(index);
    setTab('photos');
  }, [selectPhoto]);

  // Warm the neighbours so sliding to them never waits on the network.
  useEffect(() => {
    if (allPhotos.length < 2) return;
    for (const i of [activePhoto + 1, activePhoto - 1]) {
      const p = allPhotos[(i + allPhotos.length) % allPhotos.length];
      const img = new Image();
      img.src = optimizeImageUrl(p.url, { width: 1920, quality: 'auto' }) || p.url;
    }
  }, [activePhoto, allPhotos]);

  // Tell the caller (the page's gallery) which photo is on screen. The callback
  // is read from a ref: re-running on its identity would re-notify on every
  // parent render.
  const onPhotoChangeRef = useRef(onPhotoChange);
  onPhotoChangeRef.current = onPhotoChange;
  useEffect(() => {
    if (currentPhoto) onPhotoChangeRef.current?.(currentPhoto.url);
  }, [currentPhoto]);

  // Swipe the photo to step through photos: a short fling or a drag past
  // a fifth of the width changes photo; anything less springs back.
  const onPhotoDragEnd = useCallback((_: unknown, info: PanInfo) => {
    const width = containerRef.current?.clientWidth || window.innerWidth;
    const swipe = info.offset.x + info.velocity.x * 0.2;
    if (Math.abs(swipe) > width * 0.2) showPhoto(activePhoto + (swipe < 0 ? 1 : -1));
  }, [showPhoto, activePhoto, containerRef]);

  return {
    allPhotos, hasPhotos, spottedCount, activePhoto, currentPhoto, tab, setTab, photoDir,
    showPhoto, selectPhoto, jumpToPhoto, onPhotoDragEnd,
  };
}

export type PlanPhotos = ReturnType<typeof usePlanPhotos>;
