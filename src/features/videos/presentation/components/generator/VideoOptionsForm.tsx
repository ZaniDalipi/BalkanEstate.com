import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import {
  MAX_SECONDS_PER_IMAGE,
  MIN_SECONDS_PER_IMAGE,
  type VideoPreview,
  type VideoSettings,
} from '../../../domain/video';
import type { SetVideoSetting } from '../../hooks/useVideoSettings';
import { BACKGROUND_OPTIONS, MUSIC_OPTIONS, QUALITY_OPTIONS } from './videoChoices';
import { MusicNoteIcon } from './videoIcons';
import ChoiceGrid from './ChoiceGrid';
import FormatPicker from './FormatPicker';
import PreviewInfo from './PreviewInfo';

interface VideoOptionsFormProps {
  settings: VideoSettings;
  set: SetVideoSetting;
  preview: VideoPreview | undefined;
  isLoadingPreview: boolean;
  onGenerate: () => void;
}

/** Format, quality, background, pace, music and watermark, then generate. */
const VideoOptionsForm: React.FC<VideoOptionsFormProps> = ({ settings, set, preview, isLoadingPreview, onGenerate }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <FormatPicker value={settings.format} onChange={format => set('format', format)} />

      <ChoiceGrid
        label={t('seller:ui.videoGenerator.videoQuality', 'Video Quality')}
        group="quality"
        options={QUALITY_OPTIONS}
        value={settings.quality}
        onChange={quality => set('quality', quality)}
      />

      <ChoiceGrid
        label={t('seller:ui.videoGenerator.backgroundStyle', 'Background Style')}
        group="background"
        options={BACKGROUND_OPTIONS}
        value={settings.backgroundStyle}
        onChange={style => set('backgroundStyle', style)}
      />

      {/* Duration per image */}
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-3">
          {t('seller:ui.videoGenerator.durationPerImage', 'Duration per Image:')} {settings.duration}s
        </label>
        <input
          type="range"
          min={MIN_SECONDS_PER_IMAGE}
          max={MAX_SECONDS_PER_IMAGE}
          value={settings.duration}
          onChange={(e) => set('duration', parseInt(e.target.value))}
          className="w-full h-2 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-primary"
        />
        <div className="flex justify-between text-xs text-neutral-500 mt-1">
          <span>{t('seller:ui.videoGenerator.n2sQuick', '2s (Quick)')}</span>
          <span>{t('seller:ui.videoGenerator.n10sSlow', '10s (Slow)')}</span>
        </div>
      </div>

      <ChoiceGrid
        label={<>
          <MusicNoteIcon className="w-4 h-4 inline-block mr-1" />
          {t('seller:ui.videoGenerator.backgroundMusic', 'Background Music')}
        </>}
        group="music"
        options={MUSIC_OPTIONS}
        value={settings.musicStyle}
        onChange={style => set('musicStyle', style)}
      />

      {/* Watermark toggle */}
      <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-lg">
        <div>
          <span className="text-sm font-medium text-neutral-700">{t('seller:ui.videoGenerator.includeBalkanestateaiWatermark', 'Include BalkanEstateAI watermark')}</span>
          <p className="text-xs text-neutral-500">{t('seller:ui.videoGenerator.addsBrandingToYourVideo', 'Adds branding to your video for social sharing')}</p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={settings.includeWatermark}
            onChange={(e) => set('includeWatermark', e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
        </label>
      </div>

      {/* Preview info */}
      {preview && !isLoadingPreview && <PreviewInfo preview={preview} />}

      {/* Generate button */}
      <button
        onClick={onGenerate}
        className="w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
      >
        <SoftIcon name="video" className="w-6 h-6" />
        {t('seller:ui.videoGenerator.generateVideo', 'Generate Video')}
      </button>

      <p className="text-xs text-neutral-500 text-center">
        {t('seller:ui.videoGenerator.videoGenerationMayTake1', 'Video generation may take 1-3 minutes depending on the number of images.')}
      </p>
    </div>
  );
};

export default VideoOptionsForm;
