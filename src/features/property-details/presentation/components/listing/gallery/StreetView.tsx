import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props { lat: number; lng: number; isFullscreen: boolean; onToggleFullscreen: () => void }

/** Google Street View at the listing, with a full-screen toggle on phones (kept by the gallery). */
export const StreetView: React.FC<Props> = ({ lat, lng, isFullscreen, onToggleFullscreen }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <div className={`relative w-full h-full ${isFullscreen ? 'fixed inset-0 z-50 bg-black' : ''}`}>
      <iframe
        src={`https://www.google.com/maps?layer=c&cbll=${lat},${lng}&cbp=12,0,0,0,0&output=svembed`}
        className="w-full h-full border-0"
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      ></iframe>
      <button
        onClick={onToggleFullscreen}
        className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm p-3 rounded-full shadow-lg hover:bg-white transition-colors z-10 md:hidden"
        title={isFullscreen ? t('property:gallery.exitFullscreen') : t('property:gallery.fullscreen')}
      >
        {isFullscreen ? (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        )}
      </button>
    </div>
  );
};
