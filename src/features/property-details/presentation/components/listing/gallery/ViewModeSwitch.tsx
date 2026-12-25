import React from 'react';
import { useTranslation } from 'react-i18next';
import { LiquidGlassSwitch } from '@/src/shared/components/ui/LiquidGlassSwitch';
import { SoftIcon } from '@/src/shared/illustrations';
import type { GalleryView } from '../../../../domain/gallerySlides';

interface Props { hasVideo: boolean; value: GalleryView; onChange: (view: GalleryView) => void }

/** Video (when there is one), Photos and Street View. */
export const ViewModeSwitch: React.FC<Props> = ({ hasVideo, value, onChange }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <LiquidGlassSwitch
      options={[
        ...(hasVideo ? [{
          value: 'video',
          label: t('actions.video', 'Video'),
          icon: (
            <SoftIcon name="video" className="w-full h-full" />
          ),
        }] : []),
        {
          value: 'photos',
          label: t('actions.photos'),
          icon: (
            <SoftIcon name="photo" className="w-full h-full" />
          ),
        },
        {
          value: 'streetview',
          label: t('actions.streetView'),
          icon: (
            <SoftIcon name="user" className="w-full h-full" />
          ),
        },
      ]}
      value={value}
      onChange={(val) => onChange(val as GalleryView)}
      size="md"
    />
  );
};
