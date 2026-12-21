/**
 * Imported listings link to their original page as "View original listing",
 * never naming the feed (generated slugs like `user-4407ec-1797249162386`).
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import OriginalListingLink from '../features/properties/components/OriginalListingLink';
import { originalListingUrl } from '../features/properties/utils/originalListingUrl';

const URL_ = 'https://www.grunt-nekretnine.hr/nekretnina/16580';

describe('originalListingUrl', () => {
  it('keeps http(s) addresses', () => {
    expect(originalListingUrl(URL_)).toBe(URL_);
  });

  it('refuses anything else', () => {
    expect(originalListingUrl(undefined)).toBeNull();
    expect(originalListingUrl('javascript:alert(1)')).toBeNull();
    expect(originalListingUrl('not a url')).toBeNull();
  });
});

describe('OriginalListingLink', () => {
  it('links to the original listing', () => {
    // The test i18n mock renders keys, so the key names the wording chosen.
    render(<OriginalListingLink sourceUrl={URL_} />);
    const shown = screen.getByRole('link', { name: 'source.viewOriginalListing' });
    expect(shown.getAttribute('href')).toBe(URL_);
    expect(shown.getAttribute('target')).toBe('_blank');
  });

  it('shows nothing without an address', () => {
    const { container } = render(<OriginalListingLink />);
    expect(container.textContent).toBe('');
  });
});
