/**
 * Follows the iPhone/iPad "Text Size" setting.
 *
 * Chrome applies the device's font size by itself (the `text-scale` meta tag in
 * index.html). iOS only applies it to its own system text styles, so this
 * measures one of them and sets `--device-text-scale` on <html> instead.
 */

import { useEffect } from 'react';

/** Size of iOS body text at the standard Text Size setting. */
const IOS_BODY_PX = 17;

/** Scale for a measured iOS body size; 1 when it can't be read. index.css caps it. */
export function iosTextScale(bodyPx: number): number {
  if (!Number.isFinite(bodyPx) || bodyPx <= 0) return 1;
  return Math.round((bodyPx / IOS_BODY_PX) * 100) / 100;
}

function measureIosBodyPx(): number {
  const probe = document.createElement('span');
  probe.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden';
  document.body.appendChild(probe);
  const px = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return px;
}

export function useDeviceTextScale() {
  useEffect(() => {
    // Only iOS and iPadOS support this property; macOS Safari does not.
    if (!window.CSS?.supports?.('-webkit-touch-callout', 'none')) return;

    const root = document.documentElement;
    const update = () => {
      if (document.visibilityState === 'hidden') return;
      root.style.setProperty('--device-text-scale', String(iosTextScale(measureIosBodyPx())));
    };

    update();
    // The setting is changed outside the app, so check again on the way back
    document.addEventListener('visibilitychange', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      root.style.removeProperty('--device-text-scale');
    };
  }, []);
}
