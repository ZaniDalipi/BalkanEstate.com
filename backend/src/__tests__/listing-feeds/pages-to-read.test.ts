import { pagesToRead } from '../../modules/property-feeds/infrastructure/adapters/pagesToRead';

describe('pagesToRead', () => {
  it('counts every candidate page when there is no limit', () => {
    expect(pagesToRead(5000, undefined, 0, 0)).toBe(5000);
    expect(pagesToRead(5000, 0, 10, 10)).toBe(5000);
  });

  it('counts only the pages a limited fetch will read, not the whole sitemap', () => {
    expect(pagesToRead(5000, 25, 0, 0)).toBe(25);
    expect(pagesToRead(5000, 25, 4, 4)).toBe(25);
  });

  it('adds a page for each read page that was not a listing', () => {
    // 10 pages read, only 7 were listings: 18 more needed → 28 in all.
    expect(pagesToRead(5000, 25, 10, 7)).toBe(28);
  });

  it('never goes past the number of candidates', () => {
    expect(pagesToRead(12, 25, 0, 0)).toBe(12);
    expect(pagesToRead(30, 25, 20, 2)).toBe(30);
  });

  it('is done once the limit is reached', () => {
    expect(pagesToRead(5000, 25, 31, 25)).toBe(31);
  });
});
