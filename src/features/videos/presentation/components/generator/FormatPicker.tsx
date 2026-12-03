import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { VideoFormat } from '../../../domain/video';
import { FORMAT_OPTIONS } from './videoChoices';

/** Reels, landscape or square. */
const FormatPicker: React.FC<{ value: VideoFormat; onChange: (format: VideoFormat) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation();
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-3">{t('seller:ui.videoGenerator.videoFormat', 'Video Format')}</label>
      <div className="grid grid-cols-3 gap-3">
        {FORMAT_OPTIONS.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`p-4 rounded-lg border-2 transition-all text-center ${
              value === option.value
                ? 'border-primary bg-primary/5'
                : 'border-neutral-200 hover:border-neutral-300'
            }`}
          >
            <SoftIcon name={option.icon} className="w-8 h-8 mx-auto mb-1" />
            <span className="text-sm font-medium block text-neutral-800">{t(`seller:ui.videoGenerator.format.${option.value}.label`, option.label)}</span>
            <span className="text-xs text-neutral-500">{t(`seller:ui.videoGenerator.format.${option.value}.description`, option.description)}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default FormatPicker;
