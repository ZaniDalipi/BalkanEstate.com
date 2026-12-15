import { describe, it, expect } from 'vitest';
import { DEFAULT_VIDEO_SETTINGS, headerNumber, videoFileName } from '../domain/video';
import { videoKeys } from '../data/videoKeys';

describe('video rules', () => {
  it('takes an .mp4 file name from Content-Disposition, else a safe default', () => {
    expect(videoFileName('attachment; filename="villa-ohrid.mp4"')).toBe('villa-ohrid.mp4');
    expect(videoFileName("attachment; filename*=UTF-8''tour%20one.mp4")).toBe('listing-video.mp4');
    expect(videoFileName("attachment; filename*=UTF-8''tour_one.mp4")).toBe('tour_one.mp4');
    expect(videoFileName('attachment; filename="../evil.sh"')).toBe('listing-video.mp4');
    expect(videoFileName(null)).toBe('listing-video.mp4');
  });

  it('reads numeric headers, 0 when missing or invalid', () => {
    expect(headerNumber('12.5')).toBe(12.5);
    expect(headerNumber(null)).toBe(0);
    expect(headerNumber('abc')).toBe(0);
  });

  it('keeps the defaults and their request field order', () => {
    expect(Object.keys(DEFAULT_VIDEO_SETTINGS)).toEqual(['format', 'quality', 'duration', 'musicStyle', 'backgroundStyle', 'includeWatermark']);
    expect(DEFAULT_VIDEO_SETTINGS).toMatchObject({ format: 'vertical', quality: 'mobile', duration: 3, includeWatermark: true });
  });

  it('keeps the preview query key shape', () => {
    expect(videoKeys.preview('p1', 'square', 4)).toEqual(['videoPreview', 'p1', 'square', 4]);
  });
});
