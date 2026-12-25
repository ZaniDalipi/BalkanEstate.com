import type { AppView } from '@/src/shared/types/models';
import { preloadView } from '@/app/navigation/routePreload';


/**
 * Warm the chunk behind a destination as soon as the user shows intent.
 *
 * `pointerenter` covers a mouse on its way to the row; `pointerdown` covers a
 * finger, which is the case that matters — a tap holds for 80-200ms between
 * down and click, and that is the whole fetch for a chunk already in the HTTP
 * cache. The alternative is starting the fetch on click, where it lands inside
 * the page transition and gets captured as an empty frame.
 */
export function preloadHandlers(view: AppView) {
  const warm = () => preloadView(view);
  return { onPointerEnter: warm, onPointerDown: warm, onFocus: warm };
}
