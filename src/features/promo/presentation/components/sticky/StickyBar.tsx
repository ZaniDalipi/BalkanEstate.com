import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AdPage, AdPlacement } from '../../../domain/promoTypes';
import { useStickyBar } from './useStickyBar';
import { BookedBarContent, NetworkBarContent, PreviewBarContent, barCardStyle } from './StickyParts';

export { STICKY_AD_HEIGHT_VAR } from './useStickyBar';

interface StickyAdBannerProps {
  /** Which page the visitor is currently on (drives which banners load). */
  page: AdPage;
  /** Which placement slot to render. Defaults to the sticky bottom bar. */
  placement?: AdPlacement;
}

/**
 * Renders the highest-priority active banner for a page + placement as a
 * compact, self-contained card.
 *
 * Layout-critical properties (card height, image object-fit, positioning) use
 * inline styles rather than utility classes so the banner renders identically
 * regardless of the CSS build — an ad image can never blow past the card.
 */
const StickyAdBanner: React.FC<StickyAdBannerProps> = ({ page, placement = 'sticky-bottom' }) => {
  const { t } = useTranslation(['common']);
  const s = useStickyBar(page, placement);

  // Vertical anchor: clear the mobile bottom nav (3.5rem + safe area) on small
  // screens; float a small gap from the edge on desktop.
  const edgeOffset = s.isTop
    ? { top: s.isDesktop ? 12 : 'calc(env(safe-area-inset-top, 0px) + 8px)' }
    : { bottom: s.isDesktop ? 12 : 'calc(3.5rem + env(safe-area-inset-bottom, 0px) + 8px)' };
  const outerStyle: React.CSSProperties = s.isSticky
    ? { position: 'fixed', left: 0, right: 0, zIndex: 120, pointerEvents: 'none', padding: '0 12px', ...edgeOffset }
    : { position: 'relative', width: '100%', padding: '8px 12px' };
  const card = barCardStyle(s.cardHeight);

  // Nothing booked for this slot. Fill it with a network ad when one is
  // configured and consented to, otherwise render nothing at all — the sticky
  // bar has no "Your Ad Here" state outside preview, since an empty bar pinned
  // over the page would be pure obstruction.
  if (s.showPlaceholder && !s.preview.active && !s.showNetwork) return null;

  const networkOnly = s.showPlaceholder && !s.preview.active;
  const ring = s.preview.active && !networkOnly ? { outline: '3px solid #0252CD', outlineOffset: 2 } : {};

  return (
    <div style={outerStyle} role="complementary" aria-label={t('ads.advertisement', 'Advertisement')}>
      <div style={{ ...card, ...ring }}>
        {networkOnly ? (
          <NetworkBarContent onUnfilled={s.onNetworkUnfilled} onDismiss={s.dismissNetwork} />
        ) : s.showPlaceholder || !s.banner ? (
          <PreviewBarContent />
        ) : (
          <BookedBarContent banner={s.banner} onDismiss={s.dismiss} />
        )}
      </div>
    </div>
  );
};

export default StickyAdBanner;
