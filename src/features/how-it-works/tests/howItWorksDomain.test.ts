import { describe, expect, it } from 'vitest';
import { featureText } from '../domain/featureText';
import { allVideosOf, findSectionVideo, videoKind, videoSubsection, type HowItWorksVideos } from '../domain/videos';

describe('featureText', () => {
  it('puts the product numbers in for the placeholders', () => {
    expect(featureText('{listingsLimit} listings, {promotionCoupons} coupons, {teamMembersLimit} agents',
      { listingsLimit: 25, promotionCoupons: 3, teamMembersLimit: 10 })).toBe('25 listings, 3 coupons, 10 agents');
  });
  it('leaves a placeholder the product has no number for', () => {
    expect(featureText('{listingsLimit} listings', { listingsLimit: 0 })).toBe('{listingsLimit} listings');
    expect(featureText('{listingsLimit} listings', null)).toBe('{listingsLimit} listings');
  });
  it('replaces each placeholder once', () => {
    expect(featureText('{listingsLimit}/{listingsLimit}', { listingsLimit: 5 })).toBe('5/{listingsLimit}');
  });
  it('shows a stored feature object by its name', () => {
    expect(featureText({ name: 'Priority support' })).toBe('Priority support');
    expect(featureText(42)).toBe('42');
  });
});

describe('videos', () => {
  const videos: HowItWorksVideos = {
    agents: [{ _id: 'a', key: 'agents-join', url: 'https://x.test/a.mp4', title: 'Join' }],
    general: [{ _id: 'g', key: 'intro', url: 'https://www.youtube.com/embed/x', title: 'Intro' }],
  };
  it('finds a video in its own subsection', () => {
    expect(videoSubsection('agents-join')).toBe('agents');
    expect(videoSubsection('getting-started')).toBe('getting-started');
    expect(videoSubsection('intro')).toBe('general');
    expect(findSectionVideo(videos, 'agents-join')?.title).toBe('Join');
    expect(findSectionVideo(videos, 'intro')?.title).toBe('Intro');
    expect(findSectionVideo(videos, 'buyers-map')).toBeUndefined();
  });
  it('lists every video in the order sent', () => {
    expect(allVideosOf(videos).map((v) => v._id)).toEqual(['a', 'g']);
  });
  it('tells YouTube embeds from video files', () => {
    expect(videoKind('https://www.youtube.com/embed/x')).toBe('youtube');
    expect(videoKind('https://youtu.be/x')).toBe('youtube');
    expect(videoKind('https://x.test/a.mp4')).toBe('file');
    expect(videoKind('')).toBe('none');
  });
});
