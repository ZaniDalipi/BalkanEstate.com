import { describe, it, expect } from 'vitest';
import { sourceSiteName } from '../features/cities/domain/sourceSiteName';

describe('sourceSiteName', () => {
  it('names the three sources the backend links to', () => {
    expect(sourceSiteName('https://sq.wikipedia.org/wiki/Blloku')).toBe('Wikipedia');
    expect(sourceSiteName('https://www.wikidata.org/wiki/Q42')).toBe('Wikidata');
    expect(sourceSiteName('https://www.openstreetmap.org/node/1')).toBe('OpenStreetMap');
  });

  it('refuses anything else, so no stray link is shown', () => {
    expect(sourceSiteName('https://example.com/blloku')).toBeNull();
    expect(sourceSiteName('http://sq.wikipedia.org/wiki/Blloku')).toBeNull();
    expect(sourceSiteName('not a url')).toBeNull();
  });
});
