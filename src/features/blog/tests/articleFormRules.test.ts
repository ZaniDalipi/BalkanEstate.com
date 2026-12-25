import { describe, expect, it } from 'vitest';
import {
  articleContentText, articleFieldErrors, articleFormFrom, articlePayload, cleanTag, EMPTY_ARTICLE_FIELDS,
  MAX_TAGS, NEW_ARTICLE, saveFailureMessage, withTag,
} from '../domain/articleForm';

const fields = { ...EMPTY_ARTICLE_FIELDS, title: 'A good title', excerpt: 'A long enough excerpt' };
const BODY = `<p>${'word '.repeat(12)}</p>`;

describe('article form rules', () => {
  it('a new article starts empty, as a draft guide in the visual editor', () => {
    expect(NEW_ARTICLE).toEqual({ fields: EMPTY_ARTICLE_FIELDS, html: '', htmlMode: false });
    expect(EMPTY_ARTICLE_FIELDS).toMatchObject({ category: 'guide', status: 'draft', coverImageFit: 'cover', tags: [], isFeatured: false });
  });

  it('a stored article fills the form; missing values fall back; a full page opens in source mode', () => {
    expect(articleFormFrom({ title: 'T', content: '<p>x</p>', tags: ['a'], status: 'published' })).toEqual({
      fields: { ...EMPTY_ARTICLE_FIELDS, title: 'T', tags: ['a'], status: 'published' },
      html: '<p>x</p>',
      htmlMode: false,
    });
    expect(articleFormFrom({ content: '<!DOCTYPE html><html><head><style>p{}</style></head><body></body></html>' }).htmlMode).toBe(true);
    expect(articleFormFrom({}).html).toBe('');
  });

  it('cleans a typed tag', () => {
    expect(cleanTag('  Sea View! ')).toBe('sea-view');
    expect(cleanTag('--a  b--')).toBe('a-b');
    expect(cleanTag('Ünï')).toBe('n');
  });

  it('adds a tag of 2–30 characters once, while there is room', () => {
    expect(withTag([], 'Old Town')).toEqual(['old-town']);
    expect(withTag(['coast'], 'coast')).toEqual(['coast']);
    expect(withTag([], 'x')).toEqual([]);
    expect(withTag([], 'a'.repeat(31))).toEqual([]);
    const full = Array.from({ length: MAX_TAGS }, (_, i) => `t${i}`);
    expect(withTag(full, 'more')).toBe(full);
  });

  it('reads the body text without styles, scripts or tags', () => {
    expect(articleContentText('<style>p{}</style><script>x()</script><p>Hi&nbsp;there</p> ')).toBe('Hi there');
  });

  it('names what stops saving, per field', () => {
    expect(articleFieldErrors(fields, BODY)).toEqual({});
    expect(articleFieldErrors({ ...EMPTY_ARTICLE_FIELDS, coverImageUrl: 'nope' }, '')).toEqual({
      title: 'Title is required.', excerpt: 'Excerpt is required.', content: 'Article body cannot be empty.', coverImageUrl: 'Cover image URL is not valid.',
    });
    expect(articleFieldErrors({ ...fields, title: ' abcd ', excerpt: 'short' }, '<p>short</p>')).toEqual({
      title: 'Title must be at least 5 characters.', excerpt: 'Excerpt must be at least 10 characters.', content: 'Article body must be at least 50 characters.',
    });
  });

  it('builds the save body: trimmed text, empty optionals left out', () => {
    expect(articlePayload({ ...fields, title: ' T ', excerpt: ' E ', country: 'Serbia', countryCode: 'RS' }, '<p/>', 'published')).toEqual({
      title: 'T', excerpt: 'E', content: '<p/>', category: 'guide', tags: [], country: 'Serbia', countryCode: 'RS',
      coverImageUrl: undefined, coverImagePublicId: undefined, coverImageFit: 'cover', status: 'published', isFeatured: false,
    });
  });

  it('a failed save shows the server message, the error, or a general line', () => {
    expect(saveFailureMessage({ statusCode: 409, details: { message: 'Slug taken' } })).toBe('Slug taken');
    expect(saveFailureMessage({ statusCode: 500 })).toBe('Failed to save article');
    expect(saveFailureMessage(new Error('Network down'))).toBe('Network down');
    expect(saveFailureMessage('odd')).toBe('Error saving article');
    expect(saveFailureMessage(null)).toBe('Error saving article');
  });
});
