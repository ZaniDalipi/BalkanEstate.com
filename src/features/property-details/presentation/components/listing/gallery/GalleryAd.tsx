import React from 'react';
import { useTranslation } from 'react-i18next';
import { Slot as AdSlot } from '@/src/features/promo';

/**
 * The in-gallery ad: only a booked banner, never AdSense (ads may not
 * overlay the listing's photos) and never a placeholder. With nothing
 * booked the slot renders nothing, close button included.
 */
export const GalleryAd: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center px-2 pb-2 pointer-events-none">
      <div className="relative w-full max-w-2xl pointer-events-auto">
        <AdSlot
          page="property-details"
          placement="in-content"
          index={1}
          format="leaderboard"
          hidePlaceholder
          allowNetworkFill={false}
          dismiss={{
            label: t('common:ads.close', 'Close advertisement'),
            onDismiss,
          }}
        />
      </div>
    </div>
  );
};
