import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AD_FORMATS, isTallFormat, type AdFormat } from '../../../domain/adFormats';
import { selectByPlacement } from '../../../domain/placement';
import type { AdPage, AdPlacement } from '../../../domain/promoTypes';
import { useAdBanners } from '../../hooks/useBanners';
import { useAdPreview } from '../../hooks/usePreview';
import { useImpression } from '../../hooks/useImpression';
import NetworkAd, { useNetworkAdFill } from '../network/NetworkFill';
import AdvertisePlaceholder from './AdvertisePlaceholder';
import BookedBanner from './BookedBanner';

export { AD_FORMATS, type AdFormat } from '../../../domain/adFormats';

interface AdSlotProps {
  /** Which page the visitor is on (drives which banners load). */
  page: AdPage;
  /** Which placement bucket this slot pulls from. Defaults to 'in-content'. */
  placement?: AdPlacement;
  /** Which banner within the placement to show (0-based). Lets one page host
   *  several independent slots from the same placement (e.g. left/right rails). */
  index?: number;
  /** IAB ad format. Defaults to a billboard leaderboard. */
  format?: AdFormat;
  /** Extra wrapper class (e.g. spacing / column spans). */
  className?: string;
  /** Extra wrapper style. */
  style?: React.CSSProperties;
  /** When there's no booked banner, render nothing instead of the
   *  "Your Ad Here" placeholder, even in admin preview (network fill still
   *  applies). */
  hidePlaceholder?: boolean;
  /** Show the "Your Ad Here" placeholder to visitors when nothing is booked.
   *  Off by default: give it to ONE slot per page (the main in-content
   *  banner), so advertisers can find and contact us without the page
   *  turning into a row of empty ad boxes — which is what reviewers read
   *  as "low value content". Other slots show it only in admin preview. */
  showPlaceholder?: boolean;
  /** Allow AdSense to fill the slot when nothing is booked (default: true).
   *  Turn off for slots that sit over content — AdSense units must not
   *  overlay or obscure the publisher's content, e.g. listing photos. */
  allowNetworkFill?: boolean;
  /** Show a close button on a booked banner (used for the overlay in the
   *  photo gallery). Nothing is rendered — button included — when unbooked. */
  dismiss?: { label: string; onDismiss: () => void };
}

// Highlight ring shown around every slot while in preview mode.
const PREVIEW_RING: React.CSSProperties = { outline: '3px solid #0252CD', outlineOffset: 4, borderRadius: 14, position: 'relative' };

/**
 * Inline advertising slot rendered inside page content (not sticky).
 *
 * Shows, in order of preference: the booked banner for this page, placement
 * and index; an AdSense unit; the "Your Ad Here" placeholder where this slot
 * may show it; or nothing, so empty slots collapse cleanly. Layout-critical
 * properties use inline styles so the slot is exact regardless of the CSS build.
 */
const AdSlot: React.FC<AdSlotProps> = ({
  page, placement = 'in-content', index = 0, format = 'billboard', className, style,
  hidePlaceholder = false, showPlaceholder = false, allowNetworkFill = true, dismiss,
}) => {
  const { t } = useTranslation(['common']);
  const { data } = useAdBanners(page);
  const preview = useAdPreview();
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Network fill needs marketing consent and an ad unit for this format.
  const canNetworkFill = useNetworkAdFill(format);
  // Set once AdSense says it has nothing for this slot, so the space falls back
  // to the sellable placeholder rather than staying an empty grey box.
  const [networkUnfilled, setNetworkUnfilled] = useState(false);
  const handleNetworkUnfilled = useCallback(() => setNetworkUnfilled(true), []);

  const banner = selectByPlacement(data, placement)[index];
  useImpression(banner);

  // In preview mode, scroll the focused placement into view so it's easy to find.
  useEffect(() => {
    if (preview.active && preview.focus === placement && index === 0 && wrapperRef.current) {
      const el = wrapperRef.current;
      const id = window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
      return () => window.clearTimeout(id);
    }
  }, [preview.active, preview.focus, placement, index]);

  const { w, h } = AD_FORMATS[format];
  const baseBoxStyle: React.CSSProperties = {
    position: 'relative', width: '100%', maxWidth: w, aspectRatio: `${w} / ${h}`, margin: '0 auto', borderRadius: 12, overflow: 'hidden',
  };
  const label = t('ads.advertisement', 'Advertisement');
  const wrap = (children: React.ReactNode, ring = true) => (
    <div ref={wrapperRef} className={className} style={ring ? { ...style, ...(preview.active ? PREVIEW_RING : {}) } : style} role="complementary" aria-label={label}>
      {children}
    </div>
  );

  // No direct booking — fill with a network ad (AdSense) to earn revenue on
  // unsold inventory, when consented to and not in preview mode. Once AdSense
  // reports it has nothing either, fall through to the placeholder below.
  if (!banner && !preview.active && allowNetworkFill && canNetworkFill && !networkUnfilled) {
    return wrap(
      <div style={{ ...baseBoxStyle, background: '#f8fafc', border: '1px solid rgba(0,0,0,0.06)' }}>
        <NetworkAd format={format} onUnfilled={handleNetworkUnfilled} />
      </div>,
      false,
    );
  }

  // Nothing booked and nothing from the network: collapse, unless this is the
  // page's one public placeholder slot (or admin preview is showing where the
  // unbooked slots sit).
  if (!banner && (hidePlaceholder || (!preview.active && !showPlaceholder))) return null;
  if (!banner) return wrap(<AdvertisePlaceholder boxStyle={baseBoxStyle} isTall={isTallFormat(format)} />);
  return wrap(<BookedBanner banner={banner} format={format} baseBoxStyle={baseBoxStyle} dismiss={dismiss} />);
};

export default AdSlot;
