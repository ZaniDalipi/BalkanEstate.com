import React from 'react';
import { useTranslation } from 'react-i18next';
import { trackClick } from '../../../data/bannerApi';
import type { AdBanner } from '../../../domain/promoTypes';

/** The "Sponsored" tag in the banner's top-left corner. */
export const SponsoredLabel: React.FC<{ shade: number }> = ({ shade }) => {
  const { t } = useTranslation(['common']);
  return (
    <span
      style={{
        position: 'absolute',
        top: 6,
        left: 6,
        zIndex: 2,
        background: `rgba(0,0,0,${shade})`,
        color: '#fff',
        fontSize: 9,
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        padding: '2px 6px',
        borderRadius: 5,
      }}
    >
      {t('ads.sponsored', 'Sponsored')}
    </span>
  );
};

/**
 * A blurred fill of the same image behind the creative — makes ANY aspect
 * ratio fit the slot cleanly (no white bars, no cropping of the real creative).
 */
export const BlurredFill: React.FC<{ src: string; blur: number }> = ({ src, blur }) => (
  <img
    src={src}
    alt=""
    aria-hidden="true"
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      filter: `blur(${blur}px)`,
      transform: 'scale(1.15)',
      opacity: 0.9,
    }}
  />
);

/** The creative itself, linking to the advertiser; a click is tracked. */
export const BannerLink: React.FC<{ banner: AdBanner; src: string; imgRef?: (el: HTMLImageElement | null) => void }> = ({ banner, src, imgRef }) => (
  <a
    href={banner.linkUrl}
    target="_blank"
    rel="noopener noreferrer sponsored"
    onClick={() => trackClick(banner.id)}
    aria-label={banner.title}
    style={{ position: 'relative', display: 'block', width: '100%', height: '100%', zIndex: 1 }}
  >
    <img
      src={src}
      alt={banner.title}
      loading="lazy"
      ref={imgRef}
      onLoad={imgRef ? (e) => imgRef(e.currentTarget) : undefined}
      style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}
    />
  </a>
);

export const CloseIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
