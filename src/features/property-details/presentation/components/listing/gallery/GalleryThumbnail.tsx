import React, { useState } from 'react';
import { optimizeImageUrl, imageSrcSet, getPropertyImagePlaceholder } from '@/src/infrastructure/media/mediaConfig';
import { shouldCoverFrame, GALLERY_QUALITY } from '@/src/infrastructure/media/galleryImages';

/**
 * Shape of one card in the thumbnail strip: 180x128 on a phone, 195x140 above
 * it. Both land within a hair of 1.4, so one number describes the frame.
 */
const THUMB_ASPECT = 180 / 128;

/**
 * Candidate widths for a thumbnail card: roughly 1x, 2x and 3x its 195px frame,
 * rounded up to the shared stored image widths so the strip reuses the
 * same derivatives as the rest of the app (see IMAGE_WIDTH_BUCKETS).
 */
const THUMB_WIDTHS = [240, 480, 640];

/**
 * One card in the thumbnail strip.
 *
 * A thumbnail is the only place a listing shows every photo at once, so a photo
 * that does not match the card's shape has to stay recognisable rather than be
 * cropped down to whichever band sat in the middle — for a phone-shot portrait
 * that band is sky, which is how a strip of three photos ends up looking like
 * three identical blue rectangles.
 *
 * So an off-shape photo is shown whole over a blurred copy of itself, which
 * fills the side bars with that photo's own colours instead of a black slab.
 * Ordinary landscape photos are unaffected: they still fill the card edge to
 * edge, because cropping a 4:3 into a 1.4 card loses almost nothing.
 */
export const GalleryThumbnail: React.FC<{ url: string; eager: boolean }> = ({ url, eager }) => {
  // Undefined until the photo reports its natural size. `shouldCoverFrame`
  // reads that as "cover", the answer for the common case, so the card never
  // flips layout after the fact for an ordinary photo.
  const [aspect, setAspect] = useState<number | undefined>(undefined);

  const cover = shouldCoverFrame(aspect, THUMB_ASPECT);
  const placeholder = getPropertyImagePlaceholder(url);

  return (
    <>
      {/* Blurred fill behind the bars. Only mounted once we know the photo
          needs it, so a full-bleed thumbnail costs no extra request. */}
      {!cover && placeholder && (
        <img
          src={placeholder}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover blur-lg scale-150 pointer-events-none select-none"
          decoding="async"
        />
      )}
      <img
        // `limit` never crops and never upscales, so the card decides the
        // framing rather than the CDN guessing at it.
        src={optimizeImageUrl(url, { width: 480, quality: GALLERY_QUALITY, crop: 'limit' })}
        srcSet={imageSrcSet(url, THUMB_WIDTHS, { quality: GALLERY_QUALITY, crop: 'limit' }) || undefined}
        sizes="(max-width: 640px) 180px, 195px"
        alt=""
        className={`relative w-full h-full ${cover ? 'object-cover' : 'object-contain'}`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={(e) => {
          const { naturalWidth, naturalHeight } = e.currentTarget;
          if (naturalWidth > 0 && naturalHeight > 0) setAspect(naturalWidth / naturalHeight);
        }}
      />
    </>
  );
};
