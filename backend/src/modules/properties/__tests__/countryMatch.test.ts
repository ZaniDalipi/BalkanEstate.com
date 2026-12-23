import { COUNTRY_NAMES, countryNamedBy, countryNameOf } from '../domain/countryMatch';

process.env.SKIP_TEST_DB = 'true';

describe('countryNameOf', () => {
  it.each(['any', 'all', '', undefined, null])('names no country when none is chosen (%s)', (wanted) => {
    expect(countryNameOf(wanted)).toBeNull();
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
    expect(countryNameOf(key)).toBe(name);
    expect(countryNameOf(name)).toBe(name);
    expect(COUNTRY_NAMES).toContain(name);
  });

  it('keeps a country it does not know, which then finds only that', () => {
    expect(countryNameOf('Slovenia')).toBe('Slovenia');
  });
});

describe('countryNamedBy', () => {
  it('needs words that single one country out', () => {
    expect(countryNamedBy(['herzegovina'])).toBe('Bosnia and Herzegovina');
    expect(countryNamedBy(['north', 'macedonia'])).toBe('North Macedonia');
    expect(countryNamedBy(['north'])).toBeNull();
    expect(countryNamedBy(['serbia', 'kosovo'])).toBeNull();
    expect(countryNamedBy([])).toBeNull();
  });
});
