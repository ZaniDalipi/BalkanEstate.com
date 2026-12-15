import { detailProgress } from '../../services/listingAdapters/detailProgress';

describe('detailProgress', () => {
  it('counts every candidate page when there is no limit', () => {
    expect(detailProgress(5000, undefined, 0, 0)).toEqual({ total: 5000, done: 0 });
    expect(detailProgress(5000, 0, 10, 7)).toEqual({ total: 5000, done: 10 });
  });

  it('counts toward the limit, not the whole sitemap', () => {
    expect(detailProgress(5000, 25, 0, 0)).toEqual({ total: 25, done: 0 });
    expect(detailProgress(5000, 25, 4, 4)).toEqual({ total: 25, done: 4 });
  });

  it('keeps the goal fixed when a page read is not a listing', () => {
    // 10 pages read, 7 were listings: still "7 of 25", never "7 of 28".
    expect(detailProgress(5000, 25, 10, 7)).toEqual({ total: 25, done: 7 });
    expect(detailProgress(5000, 25, 40, 25)).toEqual({ total: 25, done: 25 });
  });

  it('counts pages when there are no more candidates than the limit', () => {
    expect(detailProgress(12, 25, 3, 1)).toEqual({ total: 12, done: 3 });
    expect(detailProgress(25, 25, 25, 20)).toEqual({ total: 25, done: 25 });
  });
});
