process.env.SKIP_TEST_DB = 'true';

import {
  adminPaging, articleDraft, articlePatch, isValidSlug, pagination, publicArticleCriteria, publicPaging, togglePublish,
} from '../domain/articleRules';

const NOW = new Date('2026-12-01T12:00:00Z');

describe('slugs', () => {
  it('accepts lowercase letters, digits and hyphens only', () => {
    expect(isValidSlug('tirana-prices-2026')).toBe(true);
    expect(isValidSlug('Tirana')).toBe(false);
    expect(isValidSlug('a_b')).toBe(false);
    expect(isValidSlug('')).toBe(false);
    expect(isValidSlug('a'.repeat(201))).toBe(false);
  });
});

describe('paging', () => {
  it('clamps public pages to 1.. and limits to 1..50 (default 12)', () => {
    expect(publicPaging(undefined, undefined)).toEqual({ page: 1, limit: 12, skip: 0 });
    expect(publicPaging('0', '999')).toEqual({ page: 1, limit: 50, skip: 0 });
    expect(publicPaging('3', '10')).toEqual({ page: 3, limit: 10, skip: 20 });
    expect(publicPaging('x', '-5')).toEqual({ page: 1, limit: 1, skip: 0 });
  });

  it('caps admin limits at 100 (default 20)', () => {
    expect(adminPaging(undefined, undefined)).toEqual({ page: 1, limit: 20, skip: 0 });
    expect(adminPaging('2', '500')).toEqual({ page: 2, limit: 100, skip: 100 });
  });

  it('reports the number of pages', () => {
    expect(pagination({ page: 1, limit: 12, skip: 0 }, 25)).toEqual({ page: 1, limit: 12, total: 25, totalPages: 3 });
    expect(pagination({ page: 1, limit: 12, skip: 0 }, 0).totalPages).toBe(0);
  });
});

describe('public list criteria', () => {
  it('keeps only known, string filters', () => {
    expect(publicArticleCriteria({
      country: 'Albania', category: 'market', tag: 'tirana', featured: 'true', search: '  flats  ',
    })).toEqual({ country: 'Albania', category: 'market', tag: 'tirana', featured: true, search: 'flats' });
    expect(publicArticleCriteria({ country: 'All', category: 'bogus', featured: 'yes', search: '   ' })).toEqual({});
    expect(publicArticleCriteria({ country: ['a', 'b'], tag: { $ne: 'x' } })).toEqual({});
  });

  it('truncates long values', () => {
    const c = publicArticleCriteria({ country: 'c'.repeat(150), tag: 't'.repeat(80), search: 's'.repeat(150) });
    expect(c.country).toHaveLength(100);
    expect(c.tag).toHaveLength(50);
    expect(c.search).toHaveLength(100);
  });
});

describe('new article', () => {
  it('lists the missing required fields', () => {
    expect(articleDraft({ title: 'x' }, NOW)).toEqual({ ok: false, message: 'Missing required fields: content, excerpt' });
    expect(articleDraft({}, NOW)).toEqual({ ok: false, message: 'Missing required fields: title, content, excerpt' });
  });

  it('normalises and whitelists values', () => {
    const r = articleDraft({
      title: '  T  ', content: 'c', excerpt: ' e ', category: 'bogus', tags: ['a', 1, 'b'],
      country: ' Greece ', countryCode: 'grx', coverImageUrl: ' https://x/y.jpg ', coverImageFit: 'stretch',
      status: 'published', isFeatured: 'true',
    }, NOW);
    expect(r).toEqual({
      ok: true,
      fields: {
        title: 'T', content: 'c', excerpt: 'e', category: 'guide', tags: ['a', 'b'], country: 'Greece',
        countryCode: 'GR', coverImageUrl: 'https://x/y.jpg', coverImageFit: 'cover', status: 'published',
        isFeatured: false, publishedAt: NOW,
      },
    });
  });

  it('defaults to an unpublished draft with at most 20 tags', () => {
    const r = articleDraft({ title: 'T', content: 'c', excerpt: 'e', tags: Array.from({ length: 30 }, (_, i) => `t${i}`) }, NOW);
    expect(r.ok && r.fields.status).toBe('draft');
    expect(r.ok && r.fields.publishedAt).toBeUndefined();
    expect(r.ok && r.fields.tags).toHaveLength(20);
  });
});

describe('article update', () => {
  const draft = { status: 'draft' as const, publishedAt: undefined };

  it('changes only valid, present fields', () => {
    expect(articlePatch({ title: ' New ', category: 'nope', tags: 'x', coverImageFit: 'contain' }, draft, NOW)).toEqual({
      title: 'New', country: undefined, countryCode: undefined, coverImageFit: 'contain',
    });
  });

  it('always assigns country and countryCode (clears them when omitted)', () => {
    const changes = articlePatch({}, draft, NOW);
    expect(Object.keys(changes)).toEqual(['country', 'countryCode']);
    expect(changes).toEqual({ country: undefined, countryCode: undefined });
  });

  it('sets the publish date on first publish only', () => {
    expect(articlePatch({ status: 'published' }, draft, NOW)).toMatchObject({ status: 'published', publishedAt: NOW });
    const earlier = new Date('2026-01-01');
    const again = articlePatch({ status: 'published' }, { status: 'draft', publishedAt: earlier }, NOW);
    expect(again.status).toBe('published');
    expect('publishedAt' in again).toBe(false);
    expect('status' in articlePatch({ status: 'published' }, { status: 'published' }, NOW)).toBe(false);
  });

  it('clears the cover id when sent empty', () => {
    expect(articlePatch({ coverImagePublicId: '' }, draft, NOW)).toMatchObject({ coverImagePublicId: undefined });
    expect(articlePatch({ coverImageUrl: '' }, draft, NOW)).toMatchObject({ coverImageUrl: undefined });
  });
});

describe('publish toggle', () => {
  it('unpublishes and re-publishes keeping the first date', () => {
    const first = new Date('2026-01-01');
    expect(togglePublish({ status: 'published', publishedAt: first }, NOW)).toEqual({ status: 'draft', publishedAt: first });
    expect(togglePublish({ status: 'draft', publishedAt: first }, NOW)).toEqual({ status: 'published', publishedAt: first });
    expect(togglePublish({ status: 'draft' }, NOW)).toEqual({ status: 'published', publishedAt: NOW });
  });
});
