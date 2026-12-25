/**
 * The gallery's slide rules: which slides stay mounted and where each sits,
 * stepping round the ring, the Ken Burns pan, the frame shape per view, how
 * long the intro video plays, and the photos' alt text.
 */
import type { Property } from '@/src/shared/types/models';
import { isPortraitPlatform, type VideoPlatform } from './videoEmbed';

export type GalleryView = 'photos' | 'streetview' | 'video';

/**
 * How many slides either side of the visible one stay mounted: a mounted
 * slide keeps its decoded bitmap, so stepping to a neighbour is a transform.
 */
export const SLIDE_WINDOW = 2;

/**
 * Signed distance from `current` to `index` around a ring of `length`, the
 * short way round, so wrapping from the last photo to the first still slides
 * forwards rather than rewinding through the whole strip.
 */
export const cyclicOffset = (index: number, current: number, length: number): number => {
  if (length <= 1) return 0;
  let delta = index - current;
  if (delta > length / 2) delta -= length;
  if (delta < -length / 2) delta += length;
  return delta;
};

/** The mounted slides: the visible photo plus `SLIDE_WINDOW` either side, each with its offset. */
export const windowedSlides = <T extends { url: string }>(images: readonly T[], current: number) =>
  images
    .map((item, index) => ({ item, index, offset: cyclicOffset(index, current, images.length) }))
    .filter(({ item, offset }) => !!item.url && Math.abs(offset) <= SLIDE_WINDOW);

/** The next (+1) or previous (-1) photo, wrapping round. */
export const stepIndex = (current: number, length: number, step: 1 | -1) => (current + step + length) % length;

/**
 * The Ken Burns pan of a photo that fills the frame: scale 1.14 overflows 7%
 * each side, exactly the 7% travel, so an edge never shows; the direction
 * alternates per photo. A letterboxed photo stays still.
 */
export const kenBurns = (fills: boolean, index: number) => {
  const sign = index % 2 === 0 ? 1 : -1;
  return fills
    ? { from: { scale: 1.14, x: `${7 * sign}%` }, to: { scale: 1.14, x: `${-7 * sign}%` } }
    : { from: { scale: 1, x: '0%' }, to: { scale: 1, x: '0%' } };
};

/** The frame's shape: 4:3 on a phone and 16:9 from `sm` for photos; video keeps its authored shape. */
export const galleryFrameClass = (view: GalleryView, platform: VideoPlatform) =>
  view === 'video'
    ? isPortraitPlatform(platform) ? 'aspect-[9/16] sm:aspect-[16/9]' : 'aspect-[16/9]'
    : 'aspect-[4/3] sm:aspect-[16/9]';

/** How long the intro video plays before the photos: a generated one its length (at most 10 s), an embed 10 s. */
export const introVideoMs = (generated: boolean, duration: number | undefined) =>
  generated ? Math.min(duration || 10, 10) * 1000 : 10000;

/** "Apartment in Durrës, Albania". */
export const slideAlt = (p: Pick<Property, 'propertyType' | 'city' | 'country'>) =>
  `${p.propertyType ? p.propertyType.charAt(0).toUpperCase() + p.propertyType.slice(1) : 'Property'} in ${p.city}, ${p.country}`;
