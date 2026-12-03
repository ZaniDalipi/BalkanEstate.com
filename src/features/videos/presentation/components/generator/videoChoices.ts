/** The generator's choices with their English defaults (translated by `seller:ui.videoGenerator.<group>.<value>.*`). */
import type { SoftIconName } from '@/src/shared/illustrations';
import type { BackgroundStyle, MusicStyle, VideoFormat, VideoQuality } from '../../../domain/video';

/** One selectable option; `icon` only where the card shows one. */
export interface VideoChoice<T extends string> {
  value: T;
  label: string;
  description: string;
  icon?: SoftIconName;
}

export const FORMAT_OPTIONS: (VideoChoice<VideoFormat> & { icon: SoftIconName })[] = [
  { value: 'vertical', label: 'Reels (9:16)', icon: 'phone', description: 'Instagram Reels & TikTok' },
  { value: 'horizontal', label: 'Landscape (16:9)', icon: 'desktop', description: 'YouTube & Websites' },
  { value: 'square', label: 'Square (1:1)', icon: 'photo', description: 'Instagram Feed' },
];

export const MUSIC_OPTIONS: VideoChoice<MusicStyle>[] = [
  { value: 'elegant', label: 'Elegant Piano', description: 'Perfect for luxury properties' },
  { value: 'upbeat', label: 'Upbeat Corporate', description: 'Great for modern homes' },
  { value: 'calm', label: 'Calm Ambient', description: 'Ideal for countryside properties' },
  { value: 'modern', label: 'Modern Electronic', description: 'Suits urban apartments' },
];

export const QUALITY_OPTIONS: VideoChoice<VideoQuality>[] = [
  { value: 'mobile', label: 'Mobile (720p)', description: 'Smaller file, faster loading' },
  { value: 'standard', label: 'Standard (1080p)', description: 'Full quality, larger file' },
];

export const BACKGROUND_OPTIONS: VideoChoice<BackgroundStyle>[] = [
  { value: 'elegant', label: 'Elegant Dark', description: 'Premium dark with gold accents', icon: 'sparkles' },
  { value: 'gradient', label: 'Gradient', description: 'Purple-blue gradient (Canva style)', icon: 'dusk' },
  { value: 'dark', label: 'Pure Dark', description: 'Clean dark background', icon: 'moon' },
  { value: 'blur', label: 'Blur Effect', description: 'Blurred background effect', icon: 'filter' },
];

// Where sellers post the downloaded video. We host nothing — the listing links to the post.
export const UPLOAD_PAGES: Record<'instagram' | 'tiktok' | 'youtube' | 'facebook', string> = {
  instagram: 'https://www.instagram.com/create/select/',
  tiktok: 'https://www.tiktok.com/upload',
  youtube: 'https://studio.youtube.com/channel/upload',
  facebook: 'https://www.facebook.com/reels/create/',
};
