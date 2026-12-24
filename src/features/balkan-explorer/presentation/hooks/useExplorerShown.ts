import { useMediaQuery, useShortLandscape } from '@/src/shared/hooks/useMediaQuery';

/** From the `md` breakpoint up: phones (portrait, or held sideways) do not get the explorer. Keep in step with `.bx-desktop-only` in src/index.css. */
export const EXPLORER_MIN_WIDTH_QUERY = '(min-width: 768px)';

/**
 * Whether the home page shows "Explore the Balkans" here: on tablets and
 * desktops, not on phones. On a phone the section is not mounted at all, so
 * neither its code nor its numbers are downloaded.
 */
export function useExplorerShown(): boolean {
  const wide = useMediaQuery(EXPLORER_MIN_WIDTH_QUERY);
  const phoneSideways = useShortLandscape();
  return wide && !phoneSideways;
}
