import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/types';
import { SoftIcon } from '@/src/shared/illustrations';
import type { DownloadedVideo } from '../../domain/video';
import { saveVideoToDevice } from '../../data/videoApi';
import { useVideoPreview, useGenerateVideo } from '../hooks/useVideoGeneration';
import { useVideoSettings } from '../hooks/useVideoSettings';
import { SpinnerIcon } from './generator/videoIcons';
import VideoReady from './generator/VideoReady';
import VideoOptionsForm from './generator/VideoOptionsForm';

interface VideoGeneratorProps {
  property: Property;
  onVideoGenerated?: (video: DownloadedVideo) => void;
  /** Accepted for callers' sake; the host dialog owns closing. */
  onClose?: () => void;
}

/** Render a showcase video of a listing's photos, then download it to post on social media. */
const VideoGenerator: React.FC<VideoGeneratorProps> = ({ property, onVideoGenerated }) => {
  const { t } = useTranslation();

  const { settings, set } = useVideoSettings();
  const { format, duration } = settings;

  // Fetch preview data
  const { data: preview, isLoading: isLoadingPreview } = useVideoPreview(property.id, { format, duration });

  // Render the video (kept in the browser only — never uploaded)
  const { generateVideo, isGenerating, status, error, data: generatedVideo, reset } = useGenerateVideo({
    onSuccess: (video) => onVideoGenerated?.(video),
  });

  // Check if property has enough images
  const hasImages = property.images && property.images.length > 0;

  // Handle generate video
  const handleGenerate = useCallback(() => {
    generateVideo({
      propertyId: property.id,
      videoOptions: settings,
    });
  }, [property.id, settings, generateVideo]);

  const handleDownload = useCallback(() => {
    if (generatedVideo) saveVideoToDevice(generatedVideo);
  }, [generatedVideo]);

  return (
    <div className="bg-white rounded-xl shadow-lg border border-neutral-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-primary-dark px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SoftIcon name="video" className="w-8 h-8 flex-shrink-0" />
          <div>
            <h3 className="text-lg font-semibold text-white">{t('seller:ui.videoGenerator.videoGenerator', 'Video Generator')}</h3>
            <p className="text-white/80 text-sm">{t('seller:ui.videoGenerator.createAStunningVideoReel', 'Create a stunning video reel from your property photos')}</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {!hasImages ? (
          // No images warning
          <div className="text-center py-8">
            <SoftIcon name="video" className="w-16 h-16 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-neutral-700 mb-2">{t('seller:ui.videoGenerator.noImagesAvailable', 'No Images Available')}</h4>
            <p className="text-neutral-500">
              {t('seller:ui.videoGenerator.uploadPropertyImagesFirstTo', 'Upload property images first to generate a video showcase.')}
            </p>
          </div>
        ) : isGenerating ? (
          // Generating state
          <div className="text-center py-8" role="status" aria-live="polite">
            <SpinnerIcon className="w-16 h-16 text-primary mx-auto mb-6" />
            <h4 className="text-lg font-medium text-neutral-700 mb-2">{t('seller:ui.videoGenerator.creatingYourVideo', 'Creating Your Video...')}</h4>
            <p className="text-neutral-500 text-sm">
              {t('seller:ui.videoGenerator.thisCanTakeAMinute', 'This can take a minute. Please don\'t close this window.')}
            </p>
          </div>
        ) : status === 'completed' && generatedVideo ? (
          <VideoReady
            video={generatedVideo}
            posterUrl={property.imageUrl}
            onDownload={handleDownload}
            onReset={reset}
          />
        ) : (
          // Options form for new video
          <VideoOptionsForm
            settings={settings}
            set={set}
            preview={preview}
            isLoadingPreview={isLoadingPreview}
            onGenerate={handleGenerate}
          />
        )}

        {/* Error state */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">
              {error.message || t('seller:ui.videoGenerator.failedToGenerateVideoPlease', 'Failed to generate video. Please try again.')}
            </p>
            <button
              onClick={reset}
              className="mt-2 text-red-700 underline text-sm"
            >
              {t('seller:ui.videoGenerator.tryAgain', 'Try Again')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoGenerator;
