import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePortraitLock } from '@/src/app/orientation/usePortraitLock';

/**
 * The app is portrait-only on phones. Browsers can't stop a web page from
 * rotating (iOS never lets it), so while a phone is held sideways this covers
 * the app and asks the visitor to turn it back. Nothing underneath is lost:
 * the page keeps its state and reappears as soon as the phone is upright.
 */
export const RotateDeviceOverlay: React.FC = () => {
  const { t } = useTranslation('common');
  const sideways = usePortraitLock();
  if (!sideways) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotate-device-title"
      aria-describedby="rotate-device-body"
      className="fixed inset-0 z-[2147483647] flex flex-col items-center justify-center gap-4 bg-white px-8 text-center animate-fade-in"
      data-testid="rotate-device-overlay"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-14 w-14 text-primary motion-safe:animate-pulse"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M11 18h2" />
      </svg>
      <h2 id="rotate-device-title" className="text-lg font-semibold text-neutral-900">
        {t('rotateDevice.title', { defaultValue: 'Turn your phone upright' })}
      </h2>
      <p id="rotate-device-body" className="max-w-sm text-sm text-neutral-600">
        {t('rotateDevice.body', {
          defaultValue: 'BalkanEstate works in portrait mode on phones. Rotate your phone to keep going.',
        })}
      </p>
    </div>
  );
};
