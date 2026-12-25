import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { GalleryVideo } from './useGalleryVideo';
import { GeneratedVideo } from './GeneratedVideo';
import { ExternalVideo } from './ExternalVideo';

interface Props {
  video: GalleryVideo;
  generatedVideoUrl?: string;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
}

/** The video view: the generated showcase, an embedded link, or a link out when it cannot be embedded. */
export const GalleryVideoView: React.FC<Props> = ({ video, generatedVideoUrl, isMuted, setIsMuted }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <div className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden">
      {video.hasGeneratedVideo ? (
        <GeneratedVideo src={generatedVideoUrl} isMuted={isMuted} setIsMuted={setIsMuted} onEnd={video.endVideo} />
      ) : video.videoInfo.embedUrl ? (
        <ExternalVideo video={video} />
      ) : (
      <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-neutral-900 to-neutral-800 p-6">
        <div className="text-center">
          <SoftIcon name="video" className="w-16 h-16 mx-auto mb-4" />
          <p className="text-neutral-300 text-sm mb-4">
            {t('property:gallery.videoEmbedNotSupported', 'This video link cannot be embedded directly')}
          </p>
          <a
            href={video.externalVideoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-medium rounded-lg hover:shadow-lg transition-shadow"
          >
            {t('property:gallery.openVideo', 'Open Video')}
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
      )}
    </div>
  );
};
