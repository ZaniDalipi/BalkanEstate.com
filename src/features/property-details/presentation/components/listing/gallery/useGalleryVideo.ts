import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import { isEmbeddablePlatform, videoEmbed, videoPlatform } from '../../../../domain/videoEmbed';
import { introVideoMs, type GalleryView } from '../../../../domain/gallerySlides';

/** TikTok's embed script, once loaded, renders the blockquotes it is given. */
type TikTokWindow = Window & { tiktokEmbed?: { lib?: { render?: (el: HTMLElement | null) => void } } };

/** Has TikTok's script render the blockquote shortly after, once it is in the page. */
const renderTikTok = (ref: React.RefObject<HTMLElement>) => {
  setTimeout(() => {
    (window as TikTokWindow).tiktokEmbed?.lib?.render?.(ref.current);
  }, 100);
};

/**
 * The gallery's view (photos, street view or video) and its video: a
 * generated showcase (mp4) or an embeddable link (the tour URL first, then
 * the video URL). The video plays first, then gives way to the photos (see
 * `introVideoMs`); once it has ended it does not come back by itself.
 * Loads TikTok's script for short links, and follows the height an
 * Instagram embed reports, so a reel is not cropped on a phone.
 */
export function useGalleryVideo(property: Property) {
  const [viewMode, setViewMode] = useState<GalleryView>('photos');
  const [videoEnded, setVideoEnded] = useState(false);
  const [instagramHeight, setInstagramHeight] = useState<number | null>(null);
  const tiktokBlockquoteRef = useRef<HTMLDivElement>(null);
  const instagramIframeRef = useRef<HTMLIFrameElement>(null);

  const externalVideoUrl = property.tourUrl || property.videoUrl || '';
  const platform = useMemo(() => videoPlatform(externalVideoUrl), [externalVideoUrl]);
  const videoInfo = useMemo(() => videoEmbed(externalVideoUrl), [externalVideoUrl]);
  const hasExternalVideo = !!externalVideoUrl && isEmbeddablePlatform(platform);
  const hasGeneratedVideo = !!(property.hasGeneratedVideo && property.generatedVideoUrl);
  const hasVideo = hasGeneratedVideo || hasExternalVideo;

  const endVideo = useCallback(() => {
    setViewMode('photos');
    setVideoEnded(true);
  }, []);

  useEffect(() => {
    if (videoEnded || !(hasGeneratedVideo || hasExternalVideo)) return;
    setViewMode('video');
    const timer = setTimeout(endVideo, introVideoMs(hasGeneratedVideo, property.generatedVideoDuration));
    return () => clearTimeout(timer);
  }, [hasGeneratedVideo, hasExternalVideo, videoEnded, property.generatedVideoDuration, endVideo]);

  useEffect(() => {
    if (platform !== 'tiktok' || !videoInfo.embedUrl.startsWith('blockquote:') || viewMode !== 'video') return;
    if (document.querySelector('script[src*="tiktok.com/embed.js"]')) {
      renderTikTok(tiktokBlockquoteRef);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://www.tiktok.com/embed.js';
    script.async = true;
    script.onload = () => renderTikTok(tiktokBlockquoteRef);
    document.body.appendChild(script);
  }, [platform, videoInfo.embedUrl, viewMode]);

  // Instagram reports its embed's height with the MEASURE message its own embed.js sizes iframes from.
  useEffect(() => {
    setInstagramHeight(null);
    if (platform !== 'instagram' || viewMode !== 'video') return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://www.instagram.com' && event.origin !== 'https://instagram.com') return;
      if (event.source !== instagramIframeRef.current?.contentWindow) return;
      let payload = event.data;
      if (typeof payload === 'string') {
        try { payload = JSON.parse(payload); } catch { return; }
      }
      if (payload?.type !== 'MEASURE') return;
      const height = Number(payload?.details?.height);
      if (Number.isFinite(height) && height > 0) setInstagramHeight(height);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [platform, viewMode, videoInfo.embedUrl]);

  return {
    viewMode, setViewMode, videoEnded, endVideo, externalVideoUrl, platform, videoInfo,
    hasGeneratedVideo, hasVideo, instagramHeight, tiktokBlockquoteRef, instagramIframeRef,
  };
}

export type GalleryVideo = ReturnType<typeof useGalleryVideo>;
