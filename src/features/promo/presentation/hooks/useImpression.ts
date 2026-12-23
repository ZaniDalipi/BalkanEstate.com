import { useEffect, useRef } from 'react';
import { trackImpression } from '../../data/bannerApi';
import type { AdBanner } from '../../domain/promoTypes';

/** Record one impression per banner per mount, while `visible`. */
export function useImpression(banner: AdBanner | undefined, visible = true): void {
  const trackedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!banner || !visible) return;
    if (trackedRef.current === banner.id) return;
    trackedRef.current = banner.id;
    trackImpression(banner.id);
  }, [banner, visible]);
}
