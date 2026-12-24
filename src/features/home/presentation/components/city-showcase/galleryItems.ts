import type { ElasticGalleryItem } from '@/src/features/home/presentation/components/effects/elastic-gallery';
import { optimizeImageUrl, imageSrcSet } from '@/src/infrastructure/media/mediaConfig';
import type { ShowcaseCity } from '../../../domain/showcaseCity';

/**
 * Delivery widths for a panel.
 *
 * The gallery is `max-w-6xl` (1152px) with five 16px gaps, so on a desktop wide
 * enough to fill it the expanded panel is ~476px and each collapsed sliver
 * ~119px. 960 therefore covers the expanded panel on a 2x display and nothing
 * needs more — the 1280 and 1600 candidates that used to be here were only ever
 * downloaded because `sizes` claimed every panel was half the viewport, and
 * they cost roughly three times the bytes of the file the panel actually paints.
 * The small end exists for the slivers, which pick from it.
 */
const PANEL_WIDTHS = [160, 240, 320, 480, 640, 960];

/**
 * The expanded panel: ~476px once the container is at its 1152px cap, a little
 * under half the viewport before that, and the full width of the screen below
 * `md`, where the panels stack instead of sitting side by side.
 */
const PANEL_SIZES = '(min-width: 1200px) 480px, (min-width: 768px) 45vw, 100vw';

/**
 * A collapsed sliver: a ninth of the track on desktop, which is what stops the
 * browser fetching a full-width photo for each of the five panels showing
 * nothing but a vertical city name.
 *
 * The mobile figure is deliberately half the width the sliver really occupies.
 * Stacked, a collapsed panel is the full width of the screen but only a ninth
 * of the gallery's height — a ~50px strip under a 45% black overlay with the
 * city name across it. Asking for the honest `100vw` there means a phone at 3x
 * downloading the largest candidate for all six panels; half that resolution is
 * indistinguishable through the overlay at that height and is what keeps the
 * mobile first paint down.
 */
const PANEL_SIZES_COLLAPSED = '(min-width: 1200px) 120px, (min-width: 768px) 12vw, 50vw';

/** One gallery panel for a curated city; `alt` is the translated image text. */
export function toGalleryItem(city: ShowcaseCity, alt: string): ElasticGalleryItem {
    return {
        id: city.id,
        title: city.city,
        subtitle: city.country,
        // Through the media helpers, never the raw stored URL
        // (Claude.md). A URL not on our media CDN falls through them
        // unchanged, so a manually entered photo still renders.
        //
        // `crop: 'limit'` rather than the helper's own `fill` default:
        // a panel photo narrower than the requested width would
        // otherwise be upscaled by the CDN to fill it, which is
        // exactly the blur this section has fought on the write side
        // (`cityImageService.ts`, `seedCityImages.ts`). `limit` only
        // ever scales down: a source already at 960px is delivered at
        // 960px, a smaller one is delivered at its own size — sharper
        // either way — and the `object-cover` on the panel still
        // fills the frame regardless of which it gets.
        imageUrl: optimizeImageUrl(city.imageUrl, { width: 960, quality: 'auto', crop: 'limit' }) || city.imageUrl,
        imageSrcSet: imageSrcSet(city.imageUrl, PANEL_WIDTHS, { quality: 'auto', crop: 'limit' }) || undefined,
        imageSizes: PANEL_SIZES,
        imageSizesCollapsed: PANEL_SIZES_COLLAPSED,
        // Blurred, and smaller than it was. Painted across a whole
        // panel, an unblurred 40px thumbnail reads as a broken image
        // rather than as a photo arriving; blurring it makes the same
        // ~1KB look like a deliberate colour wash, so the wait — however
        // short it now is — stops looking like a failure.
        alt,
        credit: city.imageCredit,
    };
}
