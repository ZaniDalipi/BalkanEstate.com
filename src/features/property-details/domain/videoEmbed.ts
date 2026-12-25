/**
 * A listing's video link: which platform it is on, and the URL its player
 * is embedded from. YouTube, Vimeo, TikTok, Instagram and Facebook links in
 * all their known forms; TikTok short links embed as a blockquote.
 */

export type VideoPlatform = 'tiktok' | 'instagram' | 'facebook' | 'youtube' | 'vimeo' | 'unknown';

/** The platform a video link is on. */
export const videoPlatform = (url: string): VideoPlatform => {
  if (!url) return 'unknown';
  if (url.includes('tiktok.com') || url.includes('vm.tiktok.com') || url.includes('vt.tiktok.com') || url.includes('m.tiktok.com')) return 'tiktok';
  if (url.includes('instagram.com')) return 'instagram';
  if (url.includes('facebook.com') || url.includes('fb.watch')) return 'facebook';
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
  if (url.includes('vimeo.com')) return 'vimeo';
  return 'unknown';
};

/** The platforms whose players can be embedded in the gallery frame. */
export const isEmbeddablePlatform = (platform: VideoPlatform) =>
  ['youtube', 'vimeo', 'facebook', 'tiktok', 'instagram'].includes(platform);

/** TikTok and Instagram are authored upright, so they get a portrait frame. */
export const isPortraitPlatform = (platform: VideoPlatform) => platform === 'tiktok' || platform === 'instagram';

export interface VideoEmbed {
  embedUrl: string;
  platform: string;
  tiktokInfo?: { username: string; id: string };
}

const youtube = (id: string): VideoEmbed => ({ embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`, platform: 'youtube' });
const vimeo = (id: string): VideoEmbed => ({ embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1&playsinline=1`, platform: 'vimeo' });
const tiktokPlayer = (id: string, username: string): VideoEmbed => ({
  embedUrl: `https://www.tiktok.com/player/v1/${id}?music_info=0&description=0&autoplay=1&loop=1`, platform: 'tiktok', tiktokInfo: { username, id },
});
const tiktokBlockquote = (url: string, id: string): VideoEmbed => ({ embedUrl: `blockquote:${url}`, platform: 'tiktok', tiktokInfo: { username: '', id } });
const facebook = (url: string): VideoEmbed => ({
  embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=true`, platform: 'facebook',
});

/** The embed URL for a video link; a link it does not recognise is returned as it is. */
export const videoEmbed = (url: string): VideoEmbed => {
  if (!url) return { embedUrl: '', platform: 'unknown' };

  // Without query parameters and a trailing slash, for consistent matching.
  const cleanUrl = url.split('?')[0].replace(/\/$/, '');

  // YouTube: watch?v=ID (v= first or later), embed/shorts/v/live paths, youtu.be links.
  const yt = url.match(/youtube\.com\/watch\?(?:.*&)?v=([a-zA-Z0-9_-]{11})/)
    ?? cleanUrl.match(/youtube\.com\/(?:embed|shorts|v|live)\/([a-zA-Z0-9_-]{11})/)
    ?? cleanUrl.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (yt) return youtube(yt[1]);

  // Vimeo: the player URL, channel/group/manage paths, then plain vimeo.com/ID.
  const vm = cleanUrl.match(/player\.vimeo\.com\/video\/(\d+)/)
    ?? cleanUrl.match(/vimeo\.com\/(?:channels\/[\w]+\/|groups\/[\w]+\/videos\/|manage\/videos\/)(\d+)/)
    ?? cleanUrl.match(/vimeo\.com\/(\d+)/);
  if (vm) return vimeo(vm[1]);

  // TikTok: full and mobile URLs play in TikTok's player; short and /t/ links use the blockquote embed.
  const tiktokFull = cleanUrl.match(/tiktok\.com\/@([\w.-]+)\/video\/(\d+)/);
  if (tiktokFull) return tiktokPlayer(tiktokFull[2], tiktokFull[1]);
  const tiktokMobile = cleanUrl.match(/m\.tiktok\.com\/v\/(\d+)/);
  if (tiktokMobile) return tiktokPlayer(tiktokMobile[1], '');
  const tiktokShort = cleanUrl.match(/v[mt]\.tiktok\.com\/([^\s/?#]+)/) ?? cleanUrl.match(/tiktok\.com\/t\/([^\s/?#]+)/);
  if (tiktokShort) return tiktokBlockquote(url, tiktokShort[1]);

  // Instagram: /reel/, /reels/, /p/, /tv/, also under /share/.
  const instagram = cleanUrl.match(/instagram\.com\/(?:share\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/);
  if (instagram) {
    const type = instagram[1] === 'reels' ? 'reel' : instagram[1];
    return { embedUrl: `https://www.instagram.com/${type}/${instagram[2]}/embed/`, platform: 'instagram' };
  }

  // Facebook: video.php?v= (legacy), share/v links, /videos/ and /reel/ paths, fb.watch links.
  if (url.match(/facebook\.com\/video\.php\?v=(\d+)/)
    || cleanUrl.match(/facebook\.com\/share\/v\/([A-Za-z0-9_-]+)/)
    || cleanUrl.match(/facebook\.com\/(?:watch\/?\?v=|[\w.]+\/videos\/|reel\/)(\d+)/)
    || cleanUrl.match(/fb\.watch\/([A-Za-z0-9_-]+)/)) {
    return facebook(url);
  }

  return { embedUrl: url, platform: 'other' };
};
