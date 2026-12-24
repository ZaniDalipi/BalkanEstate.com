import React from 'react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { bannerBox, bannerImageWidth, type AdFormat } from '../../../domain/adFormats';
import type { AdBanner } from '../../../domain/promoTypes';
import { useImageAspect } from '../../hooks/useImageAspect';
import { BannerLink, BlurredFill, CloseIcon, SponsoredLabel } from '../banner/BannerParts';

/** A booked banner in its box, which takes the creative's shape once it loads. */
const BookedBanner: React.FC<{
  banner: AdBanner;
  format: AdFormat;
  baseBoxStyle: React.CSSProperties;
  dismiss?: { label: string; onDismiss: () => void };
}> = ({ banner, format, baseBoxStyle, dismiss }) => {
  const { aspect, read } = useImageAspect();
  const imageSrc = optimizeImageUrl(banner.imageUrl, { width: bannerImageWidth(format), quality: 'auto' });

  return (
    <>
      <div
        style={{
          ...baseBoxStyle,
          ...bannerBox(format, aspect),
          background: '#ffffff',
          border: '1px solid rgba(0,0,0,0.08)',
          boxShadow: '0 4px 18px rgba(0,0,0,0.08)',
        }}
      >
        <SponsoredLabel shade={0.55} />
        <BlurredFill src={imageSrc} blur={18} />
        <BannerLink banner={banner} src={imageSrc} imgRef={read} />
      </div>
      {dismiss && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); dismiss.onDismiss(); }}
          aria-label={dismiss.label}
          className="absolute -top-2 -right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
        >
          <CloseIcon size={12} />
        </button>
      )}
    </>
  );
};

export default BookedBanner;
