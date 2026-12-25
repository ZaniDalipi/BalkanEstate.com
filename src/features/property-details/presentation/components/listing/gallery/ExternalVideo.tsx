import React from 'react';
import { useTranslation } from 'react-i18next';
import type { GalleryVideo } from './useGalleryVideo';
import { VideoPlatformBadge } from './VideoPlatformBadge';

/**
 * An embedded video link: TikTok short links as TikTok's blockquote, an
 * Instagram reel in a frame that takes the height it reports (see
 * useGalleryVideo), everything else in a full-frame player. Instagram's own
 * profile header already carries its branding, so it gets no badge.
 */
export const ExternalVideo: React.FC<{ video: GalleryVideo }> = ({ video }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <>
      {video.videoInfo.platform === 'tiktok' && video.videoInfo.embedUrl.startsWith('blockquote:') ? (
        <div
          ref={video.tiktokBlockquoteRef}
          className="absolute inset-0 w-full h-full flex items-center justify-center bg-black overflow-auto"
        >
          <blockquote
            className="tiktok-embed"
            cite={video.externalVideoUrl}
            data-video-id={video.videoInfo.tiktokInfo?.id}
            style={{
              maxWidth: '605px',
              minWidth: '325px',
              margin: 'auto',
            }}
          >
            <section>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={video.externalVideoUrl}
                className="block text-center p-8"
              >
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                    </svg>
                  </div>
                  <span className="text-white text-sm">{t('property:ui.propertyGallery.loadingTiktokVideo', 'Loading TikTok video...')}</span>
                </div>
              </a>
            </section>
          </blockquote>
        </div>
      ) : (
        <>
          {/* External video player for YouTube, Vimeo, Facebook, Instagram, and full TikTok URLs */}
          {video.videoInfo.platform === 'instagram' ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
              <iframe
                ref={video.instagramIframeRef}
                src={video.videoInfo.embedUrl}
                className="border-0 h-full"
                style={{ width: '480px', maxWidth: '100%' }}
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                title={t('property:ui.propertyGallery.propertyVideoTour', 'Property Video Tour')}
                scrolling="no"
              />
            </div>
          ) : (
            <iframe
              src={video.videoInfo.embedUrl}
              className="absolute inset-0 w-full h-full border-0"
              style={{ minHeight: '100%', minWidth: '100%' }}
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              title={t('property:ui.propertyGallery.propertyVideoTour', 'Property Video Tour')}
            />
          )}
        </>
      )}
      {video.platform !== 'instagram' && <VideoPlatformBadge platform={video.videoInfo.platform} />}
    </>
  );
};
