import { matchesCountry } from '../domain/countryMatch';

process.env.SKIP_TEST_DB = 'true';

describe('matchesCountry', () => {
  it.each(['any', 'all', '', undefined, null])('lets every listing through when no country is chosen (%s)', (wanted) => {
    expect(matchesCountry('Kosovo', wanted)).toBe(true);
  });

  // Every key of the search page's country menu, with the name listings store.
  it.each([
    ['albania', 'Albania'],
    ['bosnia-herzegovina', 'Bosnia and Herzegovina'],
    ['bulgaria', 'Bulgaria'],
    ['croatia', 'Croatia'],
    ['greece', 'Greece'],
    ['kosovo', 'Kosovo'],
    ['montenegro', 'Montenegro'],
    ['north-macedonia', 'North Macedonia'],
    ['romania', 'Romania'],
    ['serbia', 'Serbia'],
  ])('reads the menu key %s as %s', (key, name) => {
    expect(matchesCountry(name, key)).toBe(true);
    expect(matchesCountry(name, name)).toBe(true);
  });

  it('keeps other countries out', () => {
    expect(matchesCountry('Serbia', 'albania')).toBe(false);
    expect(matchesCountry(undefined, 'albania')).toBe(false);
  });
});
