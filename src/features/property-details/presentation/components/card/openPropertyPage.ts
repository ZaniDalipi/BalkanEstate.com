import type { Property } from '@/src/shared/types';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import { shouldOpenInNewTab } from '@/shared/utils/pwa';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { rememberOpenedProperty } from '@/src/features/map';
import { paths } from '@/src/app/router/paths';

/**
 * Open a listing from a card: in a new tab where links open in tabs, otherwise in the
 * app with the card's copy, so the detail page renders at once (it refreshes itself).
 */
export function openPropertyPage(property: Property) {
  const path = paths.property(generatePropertySlug(property));
  if (shouldOpenInNewTab()) {
    window.open(localizePath(path), '_blank', 'noopener,noreferrer');
  } else {
    rememberOpenedProperty(property.id);
    navigate(path, { state: { property } });
  }
}
