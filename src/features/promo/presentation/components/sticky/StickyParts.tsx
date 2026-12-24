import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { AdBanner } from '../../../domain/promoTypes';
import NetworkAd, { stickyNetworkSlot } from '../network/NetworkFill';
import { BannerLink, BlurredFill, CloseIcon, SponsoredLabel } from '../banner/BannerParts';

/** The bar's card: fixed height, any image fits inside. */
export const barCardStyle = (height: number): React.CSSProperties => ({
  pointerEvents: 'auto',
  margin: '0 auto',
  maxWidth: 728,
  position: 'relative',
  height,
  background: '#ffffff',
  border: '1px solid rgba(0,0,0,0.1)',
  borderRadius: 14,
  boxShadow: '0 6px 24px rgba(0,0,0,0.16)',
  overflow: 'hidden',
});

/** An AdSense unit in the bar, with its own close button. */
export const NetworkBarContent: React.FC<{ onUnfilled: () => void; onDismiss: () => void }> = ({ onUnfilled, onDismiss }) => {
  const { t } = useTranslation(['common']);
  return (
    <>
      <NetworkAd format="leaderboard" slotId={stickyNetworkSlot()} onUnfilled={onUnfilled} />
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('ads.dismiss', 'Dismiss advertisement')}
        style={{
          position: 'absolute', top: 4, right: 4, width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.45)', color: '#fff', fontSize: 13, lineHeight: 1, cursor: 'pointer',
        }}
      >
        ×
      </button>
    </>
  );
};

/** Admin preview with nothing booked: shows where the bar sits. */
export const PreviewBarContent: React.FC = () => {
  const { t } = useTranslation(['common']);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', gap: 2, backgroundColor: '#f2f2f7', color: '#1c1c1e' }}>
      <span style={{ fontWeight: 800, fontSize: 15 }}>{t('ads.yourAdHere', 'Your Ad Here')}</span>
      <span style={{ fontSize: 11, color: '#6e6e73' }}>{t('ads.stickyBottomBar', 'Sticky bottom bar')}</span>
    </div>
  );
};

/** The booked banner, and the button that hides it for the session. */
export const BookedBarContent: React.FC<{ banner: AdBanner; onDismiss: () => void }> = ({ banner, onDismiss }) => {
  const { t } = useTranslation(['common']);
  const imageSrc = optimizeImageUrl(banner.imageUrl, { width: 1000, quality: 'auto' });
  return (
    <>
      <SponsoredLabel shade={0.6} />
      <BlurredFill src={imageSrc} blur={16} />
      <BannerLink banner={banner} src={imageSrc} />
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('ads.close', 'Close advertisement')}
        style={{
          position: 'absolute', top: 6, right: 6, zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: 24, height: 24, borderRadius: '9999px', background: 'rgba(0,0,0,0.5)', color: '#fff', border: 'none', cursor: 'pointer', lineHeight: 0,
        }}
      >
        <CloseIcon size={14} />
      </button>
    </>
  );
};
