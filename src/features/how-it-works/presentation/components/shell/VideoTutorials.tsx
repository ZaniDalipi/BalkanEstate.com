import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { useHowItWorksVideos } from '../../hooks/useHowItWorksVideos';
import { allVideosOf, videoKind } from '../../../domain/videos';

/** The tutorial videos: the first admin-managed video large, the others in a grid, stand-ins when there are none. */
const VideoTutorials: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  const allVideos = allVideosOf(useHowItWorksVideos());
  return (
    <>
      {/* Video Tutorials Section */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Main Overview Video */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-neutral-800 mb-3">
            {t('howItWorks:videoTutorials.title')}
          </h2>
          <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
            {t('howItWorks:videoTutorials.subtitle')}
          </p>
        </div>

        {/* Main Video Embed - uses first DB video or fallback */}
        <div className="max-w-4xl mx-auto mb-12">
          {(() => {
            // Use first database video as the main/hero video
            const dbVideo = allVideos[0];
            const dbEmbedUrl = dbVideo?.url;
            const i18nEmbedUrl = t('howItWorks:videoTutorials.mainVideo.embedUrl');
            const embedUrl = dbEmbedUrl || (i18nEmbedUrl && !i18nEmbedUrl.includes('videoTutorials.mainVideo') ? i18nEmbedUrl : '');
            const kind = videoKind(embedUrl);
            const isYouTubeEmbed = kind === 'youtube';
            const isDirectVideo = kind === 'file';
            const videoTitle = dbVideo?.title || t('howItWorks:videoTutorials.mainVideo.title');

            if (isYouTubeEmbed) {
              return (
                <div className="relative w-full rounded-2xl overflow-hidden shadow-md" style={{ paddingBottom: '56.25%' }}>
                  <iframe
                    className="absolute top-0 left-0 w-full h-full"
                    src={embedUrl}
                    title={videoTitle}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              );
            }

            if (isDirectVideo) {
              return (
                <video
                  src={embedUrl}
                  className="w-full rounded-2xl shadow-md"
                  controls
                  preload="metadata"
                />
              );
            }

            return (
              <div className="relative w-full rounded-2xl overflow-hidden shadow-md bg-primary/5" style={{ paddingBottom: '56.25%' }}>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-400">
                  <SoftIcon name="video" className="w-16 h-16 mb-3" />
                  <span className="text-lg font-medium">{t('howItWorks:videoTutorials.comingSoon')}</span>
                </div>
              </div>
            );
          })()}
          <p className="text-center text-neutral-500 mt-3 text-sm">
            {allVideos[0]?.description || t('howItWorks:videoTutorials.mainVideo.description')}
          </p>
        </div>

        {/* Additional Tutorial Videos Grid - dynamically from database */}
        {allVideos.length > 1 && (
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-neutral-800 mb-6 text-center">
              {t('howItWorks:videoTutorials.shortVideos.title')}
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {allVideos.slice(1).map((dbVideo) => {
                const embedUrl = dbVideo.url;
                const kind = videoKind(embedUrl);
                const isYouTubeEmbed = kind === 'youtube';
                const isDirectVideo = kind === 'file';

                return (
                  <div key={dbVideo._id} className="bg-white rounded-xl shadow-md overflow-hidden border border-neutral-100 hover:shadow-lg transition-shadow">
                    {isYouTubeEmbed ? (
                      <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                        <iframe
                          className="absolute top-0 left-0 w-full h-full"
                          src={embedUrl}
                          title={dbVideo.title}
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      </div>
                    ) : isDirectVideo ? (
                      <video
                        src={embedUrl}
                        className="w-full aspect-video object-cover"
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <div className="relative w-full bg-gradient-to-br from-neutral-100 to-neutral-50 flex items-center justify-center" style={{ paddingBottom: '56.25%' }}>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-400">
                          <SoftIcon name="video" className="w-12 h-12 mb-2" />
                          <span className="text-sm">{t('howItWorks:videoTutorials.comingSoon')}</span>
                        </div>
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <SoftIcon name="video" className="w-6 h-6 flex-shrink-0" />
                        <h4 className="font-semibold text-neutral-800">
                          {dbVideo.title}
                        </h4>
                      </div>
                      {dbVideo.description && (
                        <p className="text-sm text-neutral-500">
                          {dbVideo.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default VideoTutorials;
