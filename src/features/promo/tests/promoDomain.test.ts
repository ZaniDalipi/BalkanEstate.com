import { describe, expect, it } from 'vitest';
import { bannerBox, bannerImageWidth, isTallFormat } from '../domain/adFormats';
import { inFeedBreaks } from '../domain/inFeed';
import { selectByPlacement } from '../domain/placement';
import { adsenseVerdict, type AdsenseFacts } from '../domain/adsenseVerdict';
import type { AdBanner } from '../domain/promoTypes';

describe('ad formats', () => {
  it('knows the tall units', () => {
    expect(isTallFormat('skyscraper')).toBe(true);
    expect(isTallFormat('halfpage')).toBe(true);
    expect(isTallFormat('billboard')).toBe(false);
    expect(bannerImageWidth('halfpage')).toBe(700);
    expect(bannerImageWidth('leaderboard')).toBe(1600);
  });

  it('keeps the unit shape until the creative loads', () => {
    expect(bannerBox('billboard', null)).toEqual({ maxWidth: 1000, aspectRatio: '970 / 250' });
    expect(bannerBox('skyscraper', null)).toEqual({ maxWidth: 160, aspectRatio: '160 / 600' });
  });

  it('takes the creative shape within limits', () => {
    expect(bannerBox('billboard', 4).aspectRatio).toBe('4');
    expect(bannerBox('billboard', 1).aspectRatio).toBe('1.5');
    expect(bannerBox('billboard', 20).aspectRatio).toBe('8');
    expect(bannerBox('skyscraper', 0.5).aspectRatio).toBe('0.5');
    expect(bannerBox('skyscraper', 0.1).aspectRatio).toBe(`${160 / 600}`);
    expect(bannerBox('skyscraper', 3).aspectRatio).toBe('1');
  });
});

describe('in-feed breaks', () => {
  it('places none in a list of one screen', () => {
    expect(inFeedBreaks(6)).toEqual([]);
  });

  it('places one every six cards, never after the last, at most three', () => {
    expect(inFeedBreaks(12)).toEqual([5]);
    expect(inFeedBreaks(13)).toEqual([5, 11]);
    expect(inFeedBreaks(100)).toEqual([5, 11, 17]);
    expect(inFeedBreaks(10, 2, 2)).toEqual([1, 3]);
  });
});

describe('placement', () => {
  it('keeps one placement, in order', () => {
    const b = (id: string, placement: string, order: number) => ({ id, placement, order }) as AdBanner;
    expect(selectByPlacement([b('a', 'sidebar', 2), b('b', 'header', 0), b('c', 'sidebar', 1)], 'sidebar').map((x) => x.id)).toEqual(['c', 'a']);
    expect(selectByPlacement(undefined, 'sidebar')).toEqual([]);
  });
});

describe('AdSense verdict', () => {
  const facts = (over: Partial<AdsenseFacts>): AdsenseFacts => ({
    tagLoaded: true, pauseAdRequests: 0, slots: [], answered: { filled: 0, unfilled: 0 }, ...over,
  });
  const slot = (adStatus: string | null) => ({ client: 'c', slot: 's', adStatus, claimed: true, testMode: false, size: '1x1' });

  it('names the first broken link in the chain', () => {
    expect(adsenseVerdict(facts({ tagLoaded: false }))).toMatch(/did not load/);
    expect(adsenseVerdict(facts({ pauseAdRequests: 1 }))).toMatch(/paused/);
    expect(adsenseVerdict(facts({ answered: { filled: 1, unfilled: 0 } }))).toMatch(/serving/);
    expect(adsenseVerdict(facts({ slots: [slot('unfilled')] }))).toMatch(/"unfilled" for 1 slot/);
    expect(adsenseVerdict(facts({}))).toMatch(/never asked/);
    expect(adsenseVerdict(facts({ slots: [slot(null)] }))).toMatch(/not answered yet/);
  });
});
