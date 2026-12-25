import React, { useCallback, useMemo, useState } from 'react';
import type { Property, PropertyImageTag } from '@/src/shared/types/models';
import { getFloorPlans, spotFloor } from '@/shared/utils/floorplans';
import { galleryFrameClass } from '../../../domain/gallerySlides';
import { useAutoRotate, useGalleryNavigation } from './gallery/useGalleryNavigation';
import { useSlideLoadState } from './gallery/useSlideLoadState';
import { useGalleryVideo } from './gallery/useGalleryVideo';
import { PhotoSlides } from './gallery/PhotoSlides';
import { GalleryAd } from './gallery/GalleryAd';
import { GalleryVideoView } from './gallery/GalleryVideoView';
import { StreetView } from './gallery/StreetView';
import { FloorPlanMini } from './gallery/FloorPlanMini';
import { GalleryControls } from './gallery/GalleryControls';
import { GalleryInfoOverlay } from './gallery/GalleryInfoOverlay';
import { ViewModeSwitch } from './gallery/ViewModeSwitch';
import { ThumbnailStrip } from './gallery/ThumbnailStrip';

interface PropertyGalleryProps {
  property: Property;
  onOpenEditor: (imageUrl: string) => void;
  onOpenViewer: () => void;
  onNavigateTo3DTour?: () => void;
  onView3DMap?: () => void;
  /** Open the floor plan viewer on this photo (shown when it has a floor plan spot). */
  onOpenFloorPlan?: (photoUrl: string) => void;
  // Controlled mode
  activeCategory?: PropertyImageTag | 'all';
  currentImageIndex?: number;
  onCategoryChange?: (category: PropertyImageTag | 'all') => void;
  onImageIndexChange?: (index: number) => void;
  isFavorited?: boolean;
  onFavoriteClick?: () => void;
}

/**
 * The listing's gallery: the photos (a swipeable track, turning every 5 s),
 * the intro video, and street view, with the overlays, the view switch and
 * the thumbnail strip with its category pills. Category and photo are
 * controlled by the page when it passes them.
 */
export const PropertyGallery: React.FC<PropertyGalleryProps> = ({
  property, onOpenViewer, onNavigateTo3DTour, onView3DMap, onOpenFloorPlan,
  activeCategory, currentImageIndex, onCategoryChange, onImageIndexChange, isFavorited = false, onFavoriteClick,
}) => {
  const nav = useGalleryNavigation(property, { activeCategory, currentImageIndex, onCategoryChange, onImageIndexChange });
  const slides = useSlideLoadState();
  const video = useGalleryVideo(property);
  const { viewMode, setViewMode } = video;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [galleryAdDismissed, setGalleryAdDismissed] = useState(false);

  useAutoRotate(viewMode === 'photos' && nav.images.length > 1, nav.next);

  // Where the current photo was taken on the floor plan, and that floor's plan.
  const currentSpot = useMemo(
    () => property.images?.find((img) => img.url === nav.currentImageUrl)?.floorplanSpot,
    [property.images, nav.currentImageUrl],
  );
  const currentSpotPlanUrl = useMemo(
    () => (currentSpot ? getFloorPlans(property)[spotFloor(currentSpot)]?.url : undefined),
    [currentSpot, property],
  );

  const selectCategory = useCallback((tag: PropertyImageTag | 'all') => {
    if (viewMode !== 'photos') setViewMode('photos');
    nav.selectCategory(tag);
  }, [viewMode, setViewMode, nav]);

  // The in-gallery ad appears once the visitor starts browsing photos.
  const showGalleryAd = viewMode === 'photos' && !galleryAdDismissed && nav.currentImageIndex >= 1;
  // An Instagram embed that reported its height gets exactly that height.
  const sizedToInstagram = viewMode === 'video' && video.platform === 'instagram' && !!video.instagramHeight;

  return (
    // data-no-swipe-back: a horizontal drag in here changes photo, so the
    // first swipe on the first photo must not navigate away.
    <div className="overflow-hidden shadow-sm border-b border-neutral-200" data-no-swipe-back>
      <div
        className={`relative w-full bg-neutral-900 overflow-hidden ${sizedToInstagram ? '' : galleryFrameClass(viewMode, video.platform)}`}
        style={sizedToInstagram ? { height: `${video.instagramHeight}px`, maxHeight: '90vh' } : { maxHeight: '90vh' }}
      >
        {viewMode === 'photos' && <PhotoSlides property={property} nav={nav} slides={slides} onOpenViewer={onOpenViewer} />}
        {showGalleryAd && <GalleryAd onDismiss={() => setGalleryAdDismissed(true)} />}

        {viewMode === 'video' && video.hasVideo ? (
          <GalleryVideoView video={video} generatedVideoUrl={property.generatedVideoUrl} isMuted={isMuted} setIsMuted={setIsMuted} />
        ) : viewMode === 'streetview' ? (
          <StreetView lat={property.lat} lng={property.lng} isFullscreen={isFullscreen} onToggleFullscreen={() => setIsFullscreen(!isFullscreen)} />
        ) : null}

        {viewMode === 'photos' && (
          <>
            {currentSpot && currentSpotPlanUrl && onOpenFloorPlan && (
              <FloorPlanMini currentSpot={currentSpot} currentSpotPlanUrl={currentSpotPlanUrl} currentImageUrl={nav.currentImageUrl} onOpenFloorPlan={onOpenFloorPlan} />
            )}
            <GalleryControls
              showTour={!!(video.videoEnded && property.virtualTour360Url)}
              onNavigateTo3DTour={onNavigateTo3DTour}
              onView3DMap={onView3DMap}
              isFavorited={isFavorited}
              onFavoriteClick={onFavoriteClick}
              imageCount={nav.images.length}
              onPrev={nav.prev}
              onNext={nav.next}
            />
            <GalleryInfoOverlay property={property} currentIndex={nav.currentImageIndex} imageCount={nav.images.length} />
          </>
        )}

        <div className="hidden sm:block absolute bottom-5 left-1/2 -translate-x-1/2 z-[5] pointer-events-auto">
          <ViewModeSwitch hasVideo={video.hasVideo} value={viewMode} onChange={setViewMode} />
        </div>
      </div>

      <div className="bg-white border-t border-neutral-100 px-4 sm:px-5 pt-4 pb-4">
        <div className="sm:hidden flex justify-center mb-4">
          <ViewModeSwitch hasVideo={video.hasVideo} value={viewMode} onChange={setViewMode} />
        </div>
        <ThumbnailStrip
          nav={nav}
          showingPhotos={viewMode === 'photos'}
          onSelectCategory={selectCategory}
          onBackToPhotos={() => setViewMode('photos')}
        />
      </div>
    </div>
  );
};
