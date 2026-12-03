import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { DownloadedVideo } from '../../../domain/video';
import { DownloadIcon } from './videoIcons';
import PostToPlatforms from './PostToPlatforms';

interface VideoReadyProps {
  video: DownloadedVideo;
  posterUrl?: string;
  onDownload: () => void;
  onReset: () => void;
}

/** The rendered video, playable from the browser, with download and where to post it. */
const VideoReady: React.FC<VideoReadyProps> = ({ video: generatedVideo, posterUrl, onDownload: handleDownload, onReset: reset }) => {
  const { t } = useTranslation();
  return (
    <div className="text-center py-6">
      <SoftIcon name="check" className="w-16 h-16 mx-auto mb-4" />
      <h4 className="text-lg font-medium text-neutral-700 mb-2">{t('seller:ui.videoGenerator.yourVideoIsReady', 'Your Video Is Ready!')}</h4>
      <p className="text-neutral-500 text-sm mb-6">
        {Math.round(generatedVideo.duration)}{t('seller:ui.videoGenerator.sVideoDownloadItPost', 's video — download it, post it, then add the link to your listing.')}
      </p>

      {/* Local preview (plays from the file in your browser) */}
      <div className="relative bg-neutral-900 rounded-lg overflow-hidden mb-6 max-w-md mx-auto aspect-video">
        <video
          src={generatedVideo.objectUrl}
          controls
          playsInline
          className="w-full h-full object-contain"
          poster={posterUrl}
        />
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
        >
          <DownloadIcon className="w-5 h-5" />
          {t('seller:ui.videoGenerator.downloadVideo', 'Download Video')}
        </button>
        <button
          onClick={reset}
          className="flex items-center gap-2 px-4 py-2 bg-neutral-100 text-neutral-700 rounded-lg hover:bg-neutral-200 transition-colors"
        >
          {t('seller:ui.videoGenerator.createAnother', 'Create Another')}
        </button>
      </div>

      <PostToPlatforms />
    </div>
  );
};

export default VideoReady;
