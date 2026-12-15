/**
 * When a fetch or an import of a feed is cut off, the feed row offers to
 * continue it — the fetch with the same batch it was for, the import with
 * the approved listings still waiting.
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      `${key}${opts && 'read' in opts ? ` ${opts.read}/${opts.found}` : ''}${opts && 'count' in opts ? ` ${opts.count}` : ''}`,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}));

import { resumeOffers } from '@/src/features/listing-sources/domain/resumeOffers';
import ResumeBanner from '@/src/features/listing-sources/presentation/components/ResumeBanner';

const interrupted = { status: 'interrupted' as const, found: 872, read: 340, limit: 100, newOnly: true };

describe('resumeOffers', () => {
  it('offers to continue a cut-off fetch with its batch, and the listings left to import', () => {
    expect(resumeOffers({ fetch: interrupted, importQueued: 60 }, false)).toEqual([
      { kind: 'fetch', status: 'interrupted', found: 872, read: 340, plan: { limit: 100, newOnly: true } },
      { kind: 'import', count: 60 },
    ]);
  });

  it('offers nothing when there is nothing left, or while the feed is busy', () => {
    expect(resumeOffers(undefined, false)).toEqual([]);
    expect(resumeOffers({ importQueued: 0 }, false)).toEqual([]);
    expect(resumeOffers({ fetch: interrupted, importQueued: 60 }, true)).toEqual([]);
  });
});

describe('ResumeBanner', () => {
  it('shows how far the fetch got and continues it, or the import', () => {
    const onContinueFetch = vi.fn();
    const onContinueImport = vi.fn();
    render(
      <ResumeBanner
        offers={resumeOffers({ fetch: interrupted, importQueued: 60 }, false)}
        onContinueFetch={onContinueFetch}
        onContinueImport={onContinueImport}
      />
    );
    expect(screen.getByText('resume.fetchStopped 340/872')).toBeInTheDocument();
    expect(screen.getByText('resume.importStopped 60')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'resume.continueFetch' }));
    expect(onContinueFetch).toHaveBeenCalledWith({ limit: 100, newOnly: true });
    fireEvent.click(screen.getByRole('button', { name: 'resume.continueImport' }));
    expect(onContinueImport).toHaveBeenCalled();
  });

  it('after a page reload, a fetch still running on the server is shown, not restarted', () => {
    const onContinueFetch = vi.fn();
    render(
      <ResumeBanner
        offers={resumeOffers({ fetch: { ...interrupted, status: 'running' }, importQueued: 0 }, false)}
        onContinueFetch={onContinueFetch}
        onContinueImport={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'resume.showProgress' }));
    expect(onContinueFetch).toHaveBeenCalledWith({ limit: 100, newOnly: true });
  });
});
