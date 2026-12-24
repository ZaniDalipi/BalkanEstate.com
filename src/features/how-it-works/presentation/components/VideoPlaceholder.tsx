import React from 'react';
import { findSectionVideo, type HowItWorksVideos } from '../../domain/videos';

interface VideoPlaceholderProps {
  videoKey: string;
  videos: HowItWorksVideos;
  fallbackIcon: React.ReactNode;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  className?: string;
  onClick?: () => void;
}

/** The admin-managed video for a key when there is one; otherwise an icon and a caption. */
const VideoPlaceholder: React.FC<VideoPlaceholderProps> = ({ videoKey, videos, fallbackIcon, fallbackTitle, fallbackSubtitle, className = '', onClick }) => {
  const video = findSectionVideo(videos, videoKey);

  if (video) {
    return (
      <div className={`relative ${className}`} onClick={onClick}>
        <video
          src={video.url}
          className="w-full h-full object-cover rounded-lg"
          controls
          preload="metadata"
          poster={`${video.url.replace(/\.[^.]+$/, '.jpg')}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-center ${className} ${onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
      onClick={onClick}
    >
      <div className="text-center">
        {fallbackIcon}
        <p className="font-medium">{fallbackTitle}</p>
        {fallbackSubtitle && <p className="text-sm opacity-70">{fallbackSubtitle}</p>}
      </div>
    </div>
  );
};

export default VideoPlaceholder;
