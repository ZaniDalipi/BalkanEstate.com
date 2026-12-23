import { useEffect, useMemo, useState } from 'react';
import { selectByPlacement } from '../../../domain/placement';
import type { AdPage, AdPlacement } from '../../../domain/promoTypes';
import { dismissBanner, dismissNetworkBar, isBannerDismissed, isNetworkBarDismissed } from '../../../data/promoStorage';
import { useAdBanners } from '../../hooks/useBanners';
import { useAdPreview } from '../../hooks/usePreview';
import { useImpression } from '../../hooks/useImpression';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { stickyNetworkSlot, useNetworkAdFill } from '../network/NetworkFill';

/**
 * Height the sticky bar occupies at the foot of the screen, published for the
 * app's scroll container to add to its bottom padding. Read in App.tsx.
 */
export const STICKY_AD_HEIGHT_VAR = '--sticky-ad-height';

/** The sticky bar's banner, dismissals, network fill and size. */
export function useStickyBar(page: AdPage, placement: AdPlacement) {
  const { data } = useAdBanners(page);
  const preview = useAdPreview();
  const isDesktop = useIsDesktop();
  const [dismissed, setDismissed] = useState(false);

  // Network fill for an unbooked sticky slot. It needs its own dismissal and
  // unfilled state, since there is no banner id to hang them off.
  const networkFillAllowed = useNetworkAdFill();
  const canStickyNetworkFill = networkFillAllowed && !!stickyNetworkSlot();
  const [networkUnfilled, setNetworkUnfilled] = useState(false);
  const [networkDismissed, setNetworkDismissed] = useState(isNetworkBarDismissed);

  const banner = useMemo(() => selectByPlacement(data, placement)[0], [data, placement]);

  // Restore per-session dismissal for this specific banner.
  useEffect(() => {
    if (banner) setDismissed(isBannerDismissed(banner.id));
  }, [banner]);

  useImpression(banner, !dismissed);

  const showPlaceholder = !banner || dismissed;
  const isTop = placement === 'sticky-top';
  const isSticky = isTop || placement === 'sticky-bottom';
  const showNetwork = canStickyNetworkFill && !networkUnfilled && !networkDismissed;
  // Card height — fixed so any image (square logo or wide banner) fits neatly.
  const cardHeight = isDesktop ? 96 : 68;

  /** Whether a bar is actually on screen right now — booked, or filled by AdSense. */
  const isBarOnScreen = !isTop && isSticky && (!showPlaceholder || preview.active || showNetwork);

  // Publish how much of the bottom of the screen the bar occupies, so the page
  // can pad for it. A fixed bar reserves no space of its own: without this the
  // last stretch of every page — the footer, the final section, another ad —
  // sits permanently underneath it and can never be scrolled into view.
  useEffect(() => {
    const root = document.documentElement;
    if (!isBarOnScreen) {
      root.style.removeProperty(STICKY_AD_HEIGHT_VAR);
      return undefined;
    }
    root.style.setProperty(STICKY_AD_HEIGHT_VAR, `${cardHeight + (isDesktop ? 12 : 8)}px`);
    return () => {
      root.style.removeProperty(STICKY_AD_HEIGHT_VAR);
    };
  }, [isBarOnScreen, cardHeight, isDesktop]);

  return {
    banner,
    preview,
    isDesktop,
    isTop,
    isSticky,
    cardHeight,
    showPlaceholder,
    showNetwork,
    onNetworkUnfilled: () => setNetworkUnfilled(true),
    dismissNetwork: () => {
      setNetworkDismissed(true);
      dismissNetworkBar();
    },
    dismiss: () => {
      setDismissed(true);
      if (banner) dismissBanner(banner.id);
    },
  };
}
