import React, { useMemo, useState } from 'react';
import { MorphStage, easeOutQuad, supportsWebGL } from '@/src/components/ui/morph-gallery';
import { getGallerySources, VIEWER_SIZES } from '@/config/galleryImages';

interface ViewerMorphLayerProps {
  urls: string[];
  index: number;
  /** Zoomed or annotating: the plain photo underneath takes over, the morph waits hidden. */
  hidden: boolean;
}

/** People flick through dozens of photos: the change must never make them wait. */
const PHOTO_CHANGE_MS = 300;

/** The viewer shows every photo whole, never cropped. */
const containAlways = () => false;

/**
 * The fullscreen viewer's photo change, played as the morph dissolve.
 *
 * It lies over the viewer's own <img>, which stays mounted underneath for zoom,
 * annotation and the room styler. The layer takes no pointer events, so swipes,
 * double-click zoom and drags still reach the viewer. It hides (rather than
 * unmounting, which would rebuild the WebGL context) while the plain photo is
 * needed, and removes itself for good when it cannot texture a photo or has
 * no WebGL, leaving the viewer exactly as it was.
 */
export const ViewerMorphLayer: React.FC<ViewerMorphLayerProps> = ({ urls, index, hidden }) => {
  const [off, setOff] = useState(() => !supportsWebGL());
  // Same sized source the warm-up fetches for the viewer, so a texture is a cache hit.
  const sources = useMemo(
    () => urls.map((url) => getGallerySources(url, { sizes: VIEWER_SIZES, fallbackWidth: 1920 }).src),
    [urls],
  );
  if (off || urls.length === 0) return null;

  return (
    <div
      className={`absolute inset-0 pointer-events-none ${hidden ? 'hidden' : ''}`}
      data-testid="viewer-morph-layer"
    >
      <MorphStage
        sources={sources}
        index={index}
        duration={PHOTO_CHANGE_MS}
        easing={easeOutQuad}
        // Wide and still: a soft dissolve in place. Any drift slides the photo up or down.
        edge={1}
        drift={0}
        shouldCover={containAlways}
        onStatusChange={(status) => status === 'unavailable' && setOff(true)}
      />
    </div>
  );
};
