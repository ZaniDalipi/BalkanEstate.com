import { describe, expect, it } from 'vitest';
import { isEmbeddablePlatform, isPortraitPlatform, videoEmbed, videoPlatform } from '../domain/videoEmbed';
import { cyclicOffset, galleryFrameClass, introVideoMs, kenBurns, slideAlt, stepIndex, windowedSlides } from '../domain/gallerySlides';

describe('video links', () => {
  it('names the platform', () => {
    expect(['https://vt.tiktok.com/x', 'https://instagram.com/p/1', 'https://fb.watch/1', 'https://youtu.be/x', 'https://vimeo.com/1', '', 'https://x.test']
      .map(videoPlatform)).toEqual(['tiktok', 'instagram', 'facebook', 'youtube', 'vimeo', 'unknown', 'unknown']);
    expect(isEmbeddablePlatform('unknown')).toBe(false);
    expect(isPortraitPlatform('instagram') && !isPortraitPlatform('youtube')).toBe(true);
  });

  it('embeds each known form', () => {
    expect(videoEmbed('').embedUrl).toBe('');
    expect(videoEmbed('https://www.youtube.com/live/dQw4w9WgXcQ').embedUrl).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1&enablejsapi=1');
    expect(videoEmbed('https://vimeo.com/groups/a/videos/5').embedUrl).toBe('https://player.vimeo.com/video/5?autoplay=1&playsinline=1');
    expect(videoEmbed('https://www.tiktok.com/@a.b/video/9')).toEqual({
      embedUrl: 'https://www.tiktok.com/player/v1/9?music_info=0&description=0&autoplay=1&loop=1', platform: 'tiktok', tiktokInfo: { username: 'a.b', id: '9' },
    });
    expect(videoEmbed('https://vm.tiktok.com/ZM1/')).toEqual({ embedUrl: 'blockquote:https://vm.tiktok.com/ZM1/', platform: 'tiktok', tiktokInfo: { username: '', id: 'ZM1' } });
    expect(videoEmbed('https://instagram.com/tv/Q1/').embedUrl).toBe('https://www.instagram.com/tv/Q1/embed/');
    expect(videoEmbed('https://www.facebook.com/reel/12').platform).toBe('facebook');
    expect(videoEmbed('https://x.test/v')).toEqual({ embedUrl: 'https://x.test/v', platform: 'other' });
  });
});

describe('gallery slides', () => {
  it('measures the short way round the ring', () => {
    expect(cyclicOffset(0, 9, 10)).toBe(1);
    expect(cyclicOffset(9, 0, 10)).toBe(-1);
    expect(cyclicOffset(3, 3, 1)).toBe(0);
  });

  it('keeps two slides either side mounted, skipping photos without a URL', () => {
    const imgs = Array.from({ length: 8 }, (_, i) => ({ url: i === 1 ? '' : `u${i}` }));
    expect(windowedSlides(imgs, 0).map(s => [s.index, s.offset])).toEqual([[0, 0], [2, 2], [6, -2], [7, -1]]);
  });

  it('steps and wraps', () => {
    expect([stepIndex(3, 4, 1), stepIndex(0, 4, -1)]).toEqual([0, 3]);
  });

  it('pans a filling photo, alternating direction; a letterboxed one stays still', () => {
    expect(kenBurns(true, 0)).toEqual({ from: { scale: 1.14, x: '7%' }, to: { scale: 1.14, x: '-7%' } });
    expect(kenBurns(true, 1).from.x).toBe('-7%');
    expect(kenBurns(false, 0)).toEqual({ from: { scale: 1, x: '0%' }, to: { scale: 1, x: '0%' } });
  });

  it('shapes the frame per view, times the intro video, and writes the alt text', () => {
    expect(galleryFrameClass('video', 'tiktok')).toBe('aspect-[9/16] sm:aspect-[16/9]');
    expect(galleryFrameClass('video', 'youtube')).toBe('aspect-[16/9]');
    expect(galleryFrameClass('streetview', 'youtube')).toBe('aspect-[4/3] sm:aspect-[16/9]');
    expect([introVideoMs(true, 4), introVideoMs(true, 30), introVideoMs(true, undefined), introVideoMs(false, 4)]).toEqual([4000, 10000, 10000, 10000]);
    expect(slideAlt({ propertyType: 'house', city: 'Split', country: 'Croatia' })).toBe('House in Split, Croatia');
  });
});
