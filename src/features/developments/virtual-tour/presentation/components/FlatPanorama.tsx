import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/config/mediaConfig';

/** For browsers that can't draw the sphere: the room's picture unrolled, to slide along. */
export const FlatPanorama: React.FC<{ url: string; name: string }> = ({ url, name }) => {
  const { t } = useTranslation('developments');
  return (
    <div className="absolute inset-0 flex flex-col justify-center bg-slate-950">
      <p className="px-4 pb-3 text-center text-sm text-white/80">{t('explorer.tour.flat', 'This browser can’t show the room in 360°. Slide along the picture instead.')}</p>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling area must be reachable by keyboard */}
      <div tabIndex={0} role="group" aria-label={name} className="h-[60%] overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
        <img src={optimizeImageUrl(url, { width: 1920 }) || url} alt={name} className="h-full max-w-none" />
      </div>
    </div>
  );
};
