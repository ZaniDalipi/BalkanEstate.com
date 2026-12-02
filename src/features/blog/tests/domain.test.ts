import { describe, expect, it } from 'vitest';
import { ARTICLE_CATEGORIES, countryFlag, isArticleCategory } from '../domain/article';
import { articleQueryString, relatedArticles, viewedKey } from '../domain/articleQuery';
import { isFullHtmlPage, ARTICLE_HTML_POLICY } from '../domain/articleContent';
import { articleDateLabel, articleTimeLabel, updatedDateLabel } from '../domain/articleDates';
import { canonicalUrl, shareLinks } from '../domain/articleSharing';
import { adminListQuery } from '../data/adminArticlesApi';
import { articleKeys } from '../data/articleKeys';

describe('article list query', () => {
  it('defaults to page 1 of 12', () => {
    expect(articleQueryString()).toBe('page=1&limit=12');
  });

  it('keeps the parameter order and drops a blank search', () => {
    expect(articleQueryString({ category: 'market', country: 'Albania', tag: 'tirana', page: 2, limit: 6, search: '  flats ' }))
      .toBe('category=market&country=Albania&tag=tirana&page=2&limit=6&search=flats');
    expect(articleQueryString({ search: '   ' })).toBe('page=1&limit=12');
  });

  it('clamps page and limit', () => {
    expect(articleQueryString({ page: 0, limit: 500 })).toBe('page=1&limit=50');
    expect(articleQueryString({ page: -3, limit: 0 })).toBe('page=1&limit=1');
  });
});

describe('admin list query', () => {
  it('sends page and limit 20, plus the status unless "all"', () => {
    expect(adminListQuery(1, 'all')).toBe('page=1&limit=20');
    expect(adminListQuery(3, 'draft')).toBe('page=3&limit=20&status=draft');
  });
});

describe('query keys', () => {
  it('keep the exact pre-migration shapes', () => {
    expect(articleKeys.list({ page: 1, limit: 12 })).toEqual(['articles', { category: undefined, country: undefined, tag: undefined, page: 1, limit: 12, search: undefined }]);
    expect(articleKeys.detail('a')).toEqual(['article', 'a']);
    expect(articleKeys.categories()).toEqual(['article-categories']);
    expect(articleKeys.countries()).toEqual(['article-countries']);
    expect(articleKeys.popularTags()).toEqual(['article-popular-tags']);
    expect(articleKeys.news()).toEqual(['realEstateNews']);
  });
});

describe('categories and flags', () => {
  it('knows the seven categories', () => {
    expect(ARTICLE_CATEGORIES).toHaveLength(7);
    expect(isArticleCategory('guide')).toBe(true);
    expect(isArticleCategory('sports')).toBe(false);
  });

  it('gives a flag for known countries only', () => {
    expect(countryFlag('Albania')).toBe('🇦🇱');
    expect(countryFlag('Atlantis')).toBe('');
    expect(countryFlag(undefined)).toBe('');
  });
});

describe('related articles', () => {
  it('leaves out the current article and keeps two', () => {
    const list = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }];
    expect(relatedArticles(list, 'a')).toEqual([{ slug: 'b' }, { slug: 'c' }]);
    expect(relatedArticles(list, 'z', 1)).toEqual([{ slug: 'a' }]);
  });

  it('marks views per slug', () => {
    expect(viewedKey('a')).toBe('viewed_a');
  });
});

describe('article body', () => {
  it('detects complete HTML pages', () => {
    expect(isFullHtmlPage('<!DOCTYPE html><html></html>')).toBe(true);
    expect(isFullHtmlPage('  <html><body></body></html>')).toBe(true);
    expect(isFullHtmlPage('<style>p{}</style><p>x</p>')).toBe(true);
    expect(isFullHtmlPage('<p>Plain article</p>')).toBe(false);
    expect(isFullHtmlPage(undefined)).toBe(false);
  });

  it('never allows scripts, iframes or event handlers', () => {
    expect(ARTICLE_HTML_POLICY.ALLOWED_TAGS).not.toContain('script');
    expect(ARTICLE_HTML_POLICY.ALLOWED_TAGS).not.toContain('iframe');
    expect(ARTICLE_HTML_POLICY.ALLOWED_ATTR.some(a => a.startsWith('on'))).toBe(false);
    expect(ARTICLE_HTML_POLICY.ALLOW_DATA_ATTR).toBe(false);
  });
});

describe('dates', () => {
  it('formats in US English, short or long', () => {
    expect(articleDateLabel('2026-03-01T10:00:00Z', 'short')).toBe('Mar 1, 2026');
    expect(articleDateLabel('2026-03-01T10:00:00Z', 'long')).toBe('March 1, 2026');
    expect(articleDateLabel(undefined, 'long')).toBe('');
    expect(articleTimeLabel(undefined)).toBe('');
  });

  it('shows an update date only after a day', () => {
    expect(updatedDateLabel('2026-03-01T10:00:00Z', '2026-03-01T20:00:00Z')).toBeNull();
    expect(updatedDateLabel('2026-03-01T10:00:00Z', '2026-03-05T10:00:00Z')).toBe('March 5, 2026');
    expect(updatedDateLabel(undefined, '2026-03-05T10:00:00Z')).toBeNull();
  });
});

describe('sharing', () => {
  it('builds links that all carry the article URL', () => {
    const url = 'https://balkanestateai.com/en/blog/a-b';
    const links = shareLinks('Prices & more', url);
    for (const link of Object.values(links)) expect(link).toContain(encodeURIComponent(url));
    expect(links.twitter).toContain('text=Prices%20%26%20more');
    expect(links.twitter).toContain('via=balkanestate');
    expect(links.email.startsWith('mailto:?subject=')).toBe(true);
  });

  it('drops hash and query from the canonical URL', () => {
    expect(canonicalUrl({ origin: 'https://x.com', pathname: '/en/blog/a' })).toBe('https://x.com/en/blog/a');
  });
});
