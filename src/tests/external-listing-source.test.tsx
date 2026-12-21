/**
 * Where an imported listing came from
 *
 * Feeds added by users get a generated slug (`user-4407ec-1797249162386`).
 * Visitors must never see it: the site is named after the original listing's
 * address, and when there is no name to give, nothing is said at all.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ExternalSourceBadge from '../features/properties/components/ExternalSourceBadge';
import { externalListingSource } from '../features/properties/utils/externalListingSource';

const GENERATED = 'user-4407ec-1797249162386';
const URL_ = 'https://www.grunt-nekretnine.hr/nekretnina/16580';

describe('externalListingSource', () => {
  it('names the site after the original listing address', () => {
    expect(externalListingSource(GENERATED, URL_)).toEqual({ site: 'grunt-nekretnine.hr', url: URL_ });
  });

  it('never turns a generated slug into a name', () => {
    expect(externalListingSource(GENERATED)).toEqual({ site: null, url: null });
  });

  it('falls back to a hand-picked slug', () => {
    expect(externalListingSource('grunt-nekretnine').site).toBe('Grunt Nekretnine');
  });

  it('ignores addresses that are not http(s)', () => {
    expect(externalListingSource(GENERATED, 'javascript:alert(1)')).toEqual({ site: null, url: null });
    expect(externalListingSource(GENERATED, 'not a url')).toEqual({ site: null, url: null });
  });
});

describe('ExternalSourceBadge', () => {
  it('links to the original listing on its website', () => {
    render(<ExternalSourceBadge source={GENERATED} sourceUrl={URL_} variant="link" />);
    // The test i18n mock renders keys, so the key names the wording chosen.
    const link = screen.getByRole('link', { name: 'source.viewOriginalOn' });
    expect(link.getAttribute('href')).toBe(URL_);
    expect(screen.queryByText(/user 4407ec/i)).toBeNull();
  });

  it('shows no link without an address', () => {
    const { container } = render(<ExternalSourceBadge source={GENERATED} variant="link" />);
    expect(container.textContent).toBe('');
  });

  it('shows no card badge for a generated slug without an address', () => {
    const { container } = render(<ExternalSourceBadge source={GENERATED} />);
    expect(container.textContent).toBe('');
  });

  it('shows the card badge when the website is known', () => {
    render(<ExternalSourceBadge source={GENERATED} sourceUrl={URL_} />);
    expect(screen.getByText('source.listedOn')).toBeTruthy();
  });
});
