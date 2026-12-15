import React from 'react';
import { useTranslation } from 'react-i18next';
import type { VideoPreview } from '../../../domain/video';

/** Images, length and size of the video these options would make. */
const PreviewInfo: React.FC<{ preview: VideoPreview }> = ({ preview }) => {
  const { t } = useTranslation();
  const stats = [
    { value: preview.imageCount, label: t('seller:ui.videoGenerator.images', 'Images') },
    { value: `${preview.estimatedDuration}s`, label: t('seller:ui.videoGenerator.duration', 'Duration') },
    { value: `~${preview.estimatedSizeMB}MB`, label: t('seller:ui.videoGenerator.size', 'Size') },
  ];
  return (
    <div className="bg-neutral-50 rounded-lg p-4">
      <h5 className="text-sm font-medium text-neutral-700 mb-2">{t('seller:ui.videoGenerator.videoPreview', 'Video Preview')}</h5>
      <div className="grid grid-cols-3 gap-4 text-center">
        {stats.map(stat => (
          <div key={stat.label}>
            <span className="text-2xl font-bold text-primary">{stat.value}</span>
            <p className="text-xs text-neutral-500">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PreviewInfo;
