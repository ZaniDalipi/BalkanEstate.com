process.env.SKIP_TEST_DB = 'true';

import { scopeToSearchPath } from '../../modules/property-feeds/infrastructure/adapters/sitemapScope';

const site = 'https://agency.example';
const zagrebFlats = [1, 2, 3, 4].map((n) => `${site}/nekretnina/prodaja-stan-zagreb-tresnjevka-${n}/`);
const zagrebHouse = `${site}/nekretnina/prodaja-kuca-zagreb-1/`;
const splitFlat = `${site}/nekretnina/prodaja-stan-split-1/`;
const zagrebRent = `${site}/nekretnina/najam-stan-zagreb-1/`;
const all = [...zagrebFlats, zagrebHouse, splitFlat, zagrebRent];

describe('scopeToSearchPath', () => {
  it("keeps the listings of a search page, not the whole site's", () => {
    expect(scopeToSearchPath(all, '/pretraga/prodaja-stan-zagreb/')).toEqual(zagrebFlats);
  });

  it('settles for fewer of the words when too few listings have them all', () => {
    const splitRent = `${site}/nekretnina/najam-kuca-split-1/`;
    const fewFlats = [zagrebFlats[0], zagrebHouse, `${site}/nekretnina/prodaja-kuca-zagreb-2/`, splitRent];
    // Only one has "prodaja", "stan" and "zagreb"; three have "prodaja" and "zagreb".
    expect(scopeToSearchPath(fewFlats, '/pretraga/prodaja-stan-zagreb/')).toEqual([zagrebFlats[0], zagrebHouse, fewFlats[2]]);
  });

  it('matches a word that continues ("stan" in "stanovi")', () => {
    const urls = [1, 2, 3].map((n) => `${site}/zagreb/stanovi/oglas-${n}`);
    expect(scopeToSearchPath([...urls, `${site}/split/kuce/oglas-9`], '/prodaja-stan-zagreb/')).toEqual(urls);
  });

  it('keeps every listing when the search words are not in their addresses', () => {
    const ids = [1, 2, 3, 4].map((n) => `${site}/listing/${n}`);
    expect(scopeToSearchPath(ids, '/pretraga/prodaja-stan-zagreb/')).toEqual(ids);
  });

  it('keeps every listing for a page with no words, like the home page', () => {
    expect(scopeToSearchPath(all, '/')).toEqual(all);
    expect(scopeToSearchPath(all, '/en/')).toEqual(all);
  });
});
