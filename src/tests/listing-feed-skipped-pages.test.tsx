/**
 * "Fetch 25" from a site whose pages are mostly not listings: the progress
 * keeps "X of 25" and says how many pages were left out and why, while it
 * runs and in the review afterwards.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { count?: number; read?: number; found?: number }) =>
      `${key.split(':').pop()}${opts?.count != null ? ` ${opts.count}` : ''}${opts?.read != null ? ` ${opts.read}/${opts.found}` : ''}`,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}));

import PreviewFetchProgress from '@/src/features/listing-sources/components/PreviewFetchProgress';
import ListingPreviewModal from '@/src/features/listing-sources/components/ListingPreviewModal';
import { sameSkips, skipSummary } from '@/src/features/listing-sources/utils/pageSkips';

describe('skipSummary', () => {
  it('totals the skipped pages and lists reasons, most first', () => {
    expect(skipSummary({ loadFailed: 2, noListingData: 102 })).toEqual({
      total: 104,
      reasons: [{ reason: 'noListingData', count: 102 }, { reason: 'loadFailed', count: 2 }],
    });
    expect(skipSummary({ rateLimited: 3, loadFailed: 1 }).reasons).toEqual([
      { reason: 'rateLimited', count: 3 }, { reason: 'loadFailed', count: 1 },
    ]);
    expect(skipSummary(undefined)).toEqual({ total: 0, reasons: [] });
    expect(skipSummary({ blocked: 0 })).toEqual({ total: 0, reasons: [] });
  });

  it('compares skip counts by value', () => {
    expect(sameSkips({ blocked: 1 }, { blocked: 1 })).toBe(true);
    expect(sameSkips(undefined, {})).toBe(true);
    expect(sameSkips({ blocked: 1 }, { blocked: 2 })).toBe(false);
  });
});

describe('PreviewFetchProgress with skipped pages', () => {
  it('keeps "1 of 25" and says why the other pages were left out', () => {
    render(<PreviewFetchProgress fetching={{ found: 25, detailsFetched: 1, skipped: { noListingData: 102, loadFailed: 2 } }} />);
    expect(screen.getByRole('status')).toHaveTextContent('progressReading 1/25');
    expect(screen.getByText(/skipped 104/)).toHaveTextContent('preview.skipped 104 — preview.skipReason.noListingData 102 · preview.skipReason.loadFailed 2');
  });

  it('reads "0 of 25", not "25 found", while every page so far was skipped', () => {
    render(<PreviewFetchProgress fetching={{ found: 25, detailsFetched: 0, skipped: { blocked: 4 } }} />);
    expect(screen.getByRole('status')).toHaveTextContent('progressReading 0/25');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('says nothing about skips when every page was a listing', () => {
    render(<PreviewFetchProgress fetching={{ found: 25, detailsFetched: 5, skipped: {} }} />);
    expect(screen.queryByText(/skipped/)).toBeNull();
  });
});

describe('ListingPreviewModal with skipped pages', () => {
  it('explains an empty review', () => {
    render(
      <ListingPreviewModal sourceName="eurovilla.hr" previewId="p" items={[]} skipped={{ otherType: 15 }}
        onConfirm={vi.fn()} onCancel={vi.fn()} isConfirming={false} />
    );
    expect(screen.getByText(/skipped 15/)).toHaveTextContent('otherType 15');
    expect(screen.getByText('preview.empty')).toBeInTheDocument();
  });
});

describe('feedErrorText for a site that blocks automated access', () => {
  it('shows the translated explanation instead of the server message', async () => {
    const { feedErrorText } = await import('@/src/features/listing-sources/utils/feedErrorText');
    const t = (key: string, opts?: { defaultValue?: string }) => `${key}|${opts?.defaultValue ?? ''}`;
    expect(feedErrorText(t, { message: 'eurovilla.hr answers …', code: 'siteBlocksBots' })).toMatch(/^listingFeeds:fetchError\.siteBlocksBots\|This site answers/);
    expect(feedErrorText(t, { message: 'boom' })).toBe('boom');
  });
});
