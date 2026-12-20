/**
 * A feed card in "My listing feeds" must work in a phone-wide column: every
 * button stays in the card (no row that runs off the edge), the fetch button
 * comes first, and the state the buttons show follows the feed's state.
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key.split(':').pop(),
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}));

vi.mock('@/src/features/listing-sources/presentation/context/ListingIngestProgressContext', () => ({
  useSyncSession: () => undefined,
}));

vi.mock('@/src/features/listing-sources/presentation/components/ListingIngestProgressModal', () => ({
  default: () => null,
}));

import type { ListingSource } from '@/src/features/listing-sources/data/listingSourceApi';
import { feedRowState, formatLastRun } from '@/src/features/listing-sources/domain/feedRowState';
import ListingFeedRow from '@/src/features/listing-sources/presentation/components/feedRow/ListingFeedRow';

const idle = { isRunning: false, isPreviewing: false, isDeleting: false, isClearing: false };

describe('feedRowState', () => {
  it('locks new work while a fetch, an import, a delete or a clear runs', () => {
    const none = { listingsImported: 0, listingsUpdated: 0 };
    expect(feedRowState(idle, none).locked).toBe(false);
    expect(feedRowState({ ...idle, isPreviewing: true }, none)).toMatchObject({ locked: true, fetchingPreview: true, busy: false });
    expect(feedRowState({ ...idle, isRunning: true, isPreviewing: true }, none)).toMatchObject({ locked: true, fetchingPreview: false });
    expect(feedRowState({ ...idle, isDeleting: true }, none)).toMatchObject({ locked: true, busy: true });
  });

  it('offers clearing only when something was imported, and reports live progress', () => {
    expect(feedRowState(idle, { listingsImported: 0, listingsUpdated: 0 }).hasImports).toBe(false);
    expect(feedRowState(idle, { listingsImported: 0, listingsUpdated: 2 }).hasImports).toBe(true);
    expect(feedRowState(idle, { listingsImported: 1, listingsUpdated: 0 }, { processed: 12, fetched: 48, imported: 10 }).live)
      .toEqual({ processed: 12, total: 48, pct: 25, imported: 10 });
    expect(feedRowState(idle, { listingsImported: 1, listingsUpdated: 0 }, null).live.pct).toBe(0);
  });
});

describe('formatLastRun', () => {
  const now = Date.parse('2026-12-16T12:00:00Z');
  it('says how long ago the feed ran, in the reader’s language', () => {
    expect(formatLastRun(undefined, 'en', now)).toBe('—');
    expect(formatLastRun('not a date', 'en', now)).toBe('—');
    expect(formatLastRun('2026-12-16T11:57:00Z', 'en', now)).toBe('3 min. ago');
    expect(formatLastRun('2026-12-16T09:00:00Z', 'en', now)).toBe('3 hr. ago');
    expect(formatLastRun('2026-12-14T12:00:00Z', 'en', now)).toBe('2 days ago');
    expect(formatLastRun('2026-12-16T11:59:50Z', 'en', now)).toBe('now');
  });
});

const source: ListingSource = {
  id: 's1', name: 'eurovilla.hr', slug: 'eurovilla', baseUrl: 'https://eurovilla.hr/en/search/buy-apartment/',
  enabled: true, adapterType: 'jsonld' as ListingSource['adapterType'], adapterConfig: {}, fieldMap: {},
  listingsImported: 0, listingsUpdated: 0, listingsFailed: 0, createdAt: '', updatedAt: '',
};

const renderRow = (over: Partial<React.ComponentProps<typeof ListingFeedRow>> = {}) => {
  const handlers = { onSelect: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onRun: vi.fn(), onStopFetch: vi.fn(), onResumeImport: vi.fn(), onToggleEnabled: vi.fn(), onClearImports: vi.fn() };
  render(
    <ListingFeedRow source={source} selected={false} isRunning={false} isDeleting={false} isToggling={false} isClearing={false} {...handlers} {...over} />
  );
  return handlers;
};

describe('ListingFeedRow', () => {
  it('lays its buttons out in a grid that wraps inside the card, fetch first', () => {
    renderRow();
    const fetchBtn = screen.getByRole('button', { name: 'runNow' });
    const grid = fetchBtn.parentElement as HTMLElement;
    expect(grid.className).toMatch(/\bgrid\b/);
    // Unprefixed shrink-0 kept the old row at full width, so it ran off a narrow card.
    expect(grid.className).not.toMatch(/(^|\s)(flex-)?shrink-0(\s|$)/);
    expect(grid.firstElementChild).toBe(fetchBtn);
    expect(screen.getByRole('button', { name: 'delete' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'clearImports' })).not.toBeInTheDocument();
  });

  it('fetches with the batch picked on the row, and the actions do what they say', () => {
    const h = renderRow();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'runNow' }));
    expect(h.onRun).toHaveBeenCalledWith({ limit: 100, newOnly: true });
    fireEvent.click(screen.getByRole('button', { name: 'edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'disable' }));
    expect(h.onEdit).toHaveBeenCalled();
    expect(h.onDelete).toHaveBeenCalled();
    expect(h.onToggleEnabled).toHaveBeenCalled();
  });

  it('while a fetch runs, shows its progress and blocks another fetch', () => {
    renderRow({ isPreviewing: true, previewFetch: { found: 2000 } as React.ComponentProps<typeof ListingFeedRow>['previewFetch'] });
    expect(screen.getByRole('button', { name: 'preview.fetchingShort' })).toBeDisabled();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeDisabled();
  });

  it('can stop a fetch that is running', () => {
    const fetching = { found: 2000 } as React.ComponentProps<typeof ListingFeedRow>['previewFetch'];
    const h = renderRow({ isPreviewing: true, previewFetch: fetching });
    fireEvent.click(screen.getByRole('button', { name: 'preview.stopAria' }));
    expect(h.onStopFetch).toHaveBeenCalledTimes(1);
  });

  it('while stopping, the Stop button waits for the server', () => {
    const stopping = { found: 2000, stopping: true } as React.ComponentProps<typeof ListingFeedRow>['previewFetch'];
    renderRow({ isPreviewing: true, previewFetch: stopping });
    const stop = screen.getByRole('button', { name: 'preview.stopAria' });
    expect(stop).toBeDisabled();
    expect(stop).toHaveTextContent('preview.stopping');
  });

  it('shows no Stop when nothing is being fetched', () => {
    renderRow();
    expect(screen.queryByRole('button', { name: 'preview.stopAria' })).toBeNull();
  });

  it('offers clearing once the feed has imported listings', () => {
    const h = renderRow({ source: { ...source, listingsImported: 3 } });
    fireEvent.click(screen.getByRole('button', { name: 'clearImports' }));
    expect(h.onClearImports).toHaveBeenCalled();
  });
});
