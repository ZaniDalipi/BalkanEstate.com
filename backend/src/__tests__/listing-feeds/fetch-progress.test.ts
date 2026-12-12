import { fetchProgress } from '../../services/listingAdapters/fetchProgress';
import { addSkip, skippedTotal } from '../../services/listingAdapters/pageSkips';

describe('fetchProgress', () => {
  it('counts pages read of every candidate when there is no limit', () => {
    expect(fetchProgress(5000, undefined, 0, 0)).toEqual({ total: 5000, done: 0 });
    expect(fetchProgress(5000, 0, 10, 3)).toEqual({ total: 5000, done: 10 });
  });

  it('counts pages read when the limit covers every candidate', () => {
    expect(fetchProgress(12, 25, 5, 1)).toEqual({ total: 12, done: 5 });
  });

  it('keeps the total at the limit when pages turn out not to be listings', () => {
    // Was "2 of 26", "3 of 27": now the total stays at 25.
    expect(fetchProgress(5000, 25, 1, 1)).toEqual({ total: 25, done: 1 });
    expect(fetchProgress(5000, 25, 2, 1)).toEqual({ total: 25, done: 1 });
    expect(fetchProgress(5000, 25, 15, 0)).toEqual({ total: 25, done: 0 });
  });

  it('is full once the limit is reached', () => {
    expect(fetchProgress(5000, 25, 31, 25)).toEqual({ total: 25, done: 25 });
  });
});

describe('page skips', () => {
  it('counts skipped pages by reason', () => {
    const skips = addSkip(addSkip(addSkip({}, 'noListingData'), 'noListingData'), 'loadFailed');
    expect(skips).toEqual({ noListingData: 2, loadFailed: 1 });
    expect(skippedTotal(skips)).toBe(3);
    expect(skippedTotal(undefined)).toBe(0);
  });
});
