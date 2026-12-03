import { describe, it, expect } from 'vitest';
import { guideArticleJsonLd, guideDescription, guidesIndexJsonLd } from '../domain/guideSchema';

const guide = {
  country: 'Albania',
  foreignBuy: 'Foreigners can buy apartments and houses',
  sources: [{ name: 'ASHK', url: 'https://ashk.gov.al' }, { name: 'Notary chamber' }],
};

describe('guide structured data', () => {
  it('lists every guide on the index', () => {
    expect(guidesIndexJsonLd([{ country: 'Albania' }, { country: 'Serbia' }], '2026-10-11', 'https://x.test')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Property Buying Guides - Balkans',
      description: 'How buying property works in 10 Balkan countries.',
      dateModified: '2026-10-11',
      publisher: { '@id': 'https://x.test/#organization' },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: 2,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'How to Buy Property in Albania' },
          { '@type': 'ListItem', position: 2, name: 'How to Buy Property in Serbia' },
        ],
      },
    });
  });

  it('describes one guide as an article citing only sources with a URL', () => {
    expect(guideArticleJsonLd(guide, 'How to Buy Property in Albania', '2026-10-11', 'https://x.test')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'How to Buy Property in Albania',
      about: { '@type': 'Country', name: 'Albania' },
      dateModified: '2026-10-11',
      author: { '@id': 'https://x.test/#organization' },
      publisher: { '@id': 'https://x.test/#organization' },
      citation: ['https://ashk.gov.al'],
    });
  });

  it('caps the description at 300 characters', () => {
    expect(guideDescription('T', guide)).toBe('T: foreign ownership rules, taxes, residency, the legal steps and the official registry to check. Foreigners can buy apartments and houses.');
    expect(guideDescription('T', { ...guide, foreignBuy: 'x'.repeat(400) })).toHaveLength(300);
  });
});
