/** An admin-managed tutorial video (GET /site-content/how-it-works, grouped by subsection). */
export interface SiteVideo {
  _id: string;
  key: string;
  url: string;
  title: string;
  description?: string;
  subsection?: string;
}

export type HowItWorksVideos = Record<string, SiteVideo[]>;

const KNOWN_SUBSECTIONS = ['getting-started', 'premium-features', 'agencies', 'agents', 'buyers', 'sellers'];

/** The subsection a video key belongs to ("agents-join" → "agents"); "general" otherwise. */
export const videoSubsection = (videoKey: string): string =>
  KNOWN_SUBSECTIONS.find((sub) => videoKey.startsWith(sub + '-') || videoKey === sub) ?? 'general';

/** The video stored under a key, looked up in the key's own subsection. */
export const findSectionVideo = (videos: HowItWorksVideos, videoKey: string): SiteVideo | undefined =>
  (videos[videoSubsection(videoKey)] || []).find((v) => v.key === videoKey);

/** Every video, subsection by subsection, in the order the API sent them. */
export const allVideosOf = (videos: HowItWorksVideos): SiteVideo[] => Object.values(videos).flat();

/** How a video URL is shown: a YouTube embed, a video file, or nothing. */
export const videoKind = (url: string | undefined | null): 'youtube' | 'file' | 'none' => {
  if (!url) return 'none';
  return url.includes('youtube.com/embed') || url.includes('youtu.be') ? 'youtube' : 'file';
};
