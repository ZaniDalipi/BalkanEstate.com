/** Listing video: the options a seller picks and what the server sends back. Pure. */

export type VideoFormat = 'vertical' | 'horizontal' | 'square';
export type VideoQuality = 'standard' | 'mobile';
export type MusicStyle = 'elegant' | 'upbeat' | 'calm' | 'modern';
export type BackgroundStyle = 'gradient' | 'blur' | 'dark' | 'elegant';

export interface VideoGenerationOptions {
  format?: VideoFormat;
  quality?: VideoQuality; // 'mobile' (default) for smaller file size, 'standard' for full quality
  duration?: number; // seconds per image (2-10)
  includeWatermark?: boolean;
  musicStyle?: MusicStyle;
  backgroundStyle?: BackgroundStyle;
}

/** A rendered video held in the browser only (an object URL over the blob). */
export interface DownloadedVideo {
  blob: Blob;
  /** `URL.createObjectURL(blob)` — revoke it when the video is discarded. */
  objectUrl: string;
  fileName: string;
  duration: number;
  width: number;
  height: number;
}

export interface VideoPreview {
  imageCount: number;
  estimatedDuration: number;
  estimatedSizeMB: number;
  formats: {
    vertical: { width: number; height: number; description: string };
    horizontal: { width: number; height: number; description: string };
    square: { width: number; height: number; description: string };
  };
  backgroundStyles: {
    gradient: string;
    blur: string;
    dark: string;
    elegant: string;
  };
  musicStyles: {
    elegant: string;
    upbeat: string;
    calm: string;
    modern: string;
  };
}

/** File name from a Content-Disposition header, or a safe default (an .mp4 name only). */
export function videoFileName(disposition: string | null): string {
  const match = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const name = match ? decodeURIComponent(match[1]) : '';
  return /^[\w.-]+\.mp4$/i.test(name) ? name : 'listing-video.mp4';
}

/** A numeric response header, 0 when missing or not a number. */
export function headerNumber(value: string | null): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Every option set, as the generator form holds them. */
export type VideoSettings = Required<VideoGenerationOptions>;

/** The form's starting point; key order is the request body's field order. */
export const DEFAULT_VIDEO_SETTINGS: VideoSettings = {
  format: 'vertical',
  quality: 'mobile', // smaller file size by default
  duration: 3,
  musicStyle: 'elegant',
  backgroundStyle: 'elegant',
  includeWatermark: true,
};

/** Seconds per image the slider allows. */
export const MIN_SECONDS_PER_IMAGE = 2;
export const MAX_SECONDS_PER_IMAGE = 10;
