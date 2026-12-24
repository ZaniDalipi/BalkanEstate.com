/** Reading saved searches, new and old, and what they ask the database for. */
import fs from 'fs';
import path from 'path';
import { listingQueryOf } from '../domain/listingQueryOf';
import { readNewSavedSearch } from '../domain/newSavedSearch';
import { restOfWeek, weekend } from '../domain/openHouseDays';
import { publicSavedSearch } from '../domain/publicSavedSearch';
import { readArea } from '../domain/savedArea';
import { readFilters } from '../domain/savedFilters';
import { hasSeen, seenWith } from '../domain/seenListings';
import { readTypedText } from '../domain/typedText';
import { encodeId } from '../../../shared/utils/idObfuscation';

process.env.SKIP_TEST_DB = 'true';

const EXAMPLES: { name: string; filters: Record<string, unknown>; query: Record<string, unknown> }[] = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../../../../src/features/search/tests/savedSearchQueries.json'), 'utf8'),
);
const AREA = '{"_southWest":{"lat":41,"lng":19},"_northEast":{"lat":42,"lng":20}}';
const now = new Date('2026-07-15T10:00:00Z'); // a Wednesday

describe('a saved search asks what the search page asks', () => {
  // The page's side of the same examples: src/features/search/tests/savedSearchQueries.test.ts
  it.each(EXAMPLES)('$name', ({ filters, query }) => {
    expect(listingQueryOf(readFilters(filters).filters, null, now)).toEqual(query);
  });

  it('adds the drawn area and the days "this weekend" means', () => {
    expect(listingQueryOf({ openHouseWeekend: true }, { south: 41, west: 19, north: 42, east: 20 }, now)).toMatchObject({
      south: '41', west: '19', north: '42', east: '20',
      openHouseFrom: '2026-07-17T22:00:00.000Z', openHouseTo: '2026-07-19T22:00:00.000Z',
    });
  });
});

describe('open house days', () => {
  it('follow the local clock, also when it changes that weekend', () => {
    // Clocks go back on Sunday 25 October 2026.
    expect(weekend(new Date('2026-10-23T10:00:00Z'))).toEqual({ from: new Date('2026-10-23T22:00:00Z'), to: new Date('2026-10-25T23:00:00Z') });
    // Already Sunday there, still Saturday in UTC.
    expect(weekend(new Date('2026-07-18T22:30:00Z')).from).toEqual(new Date('2026-07-17T22:00:00Z'));
    expect(restOfWeek(now)).toEqual({ from: now, to: new Date('2026-07-19T22:00:00Z') });
  });
});

describe('typed text', () => {
  it.each([
    ['Budva', '"Budva"', null],
    ['Bar, Montenegro', '"Bar"', 'Montenegro'],
    ['Herzegovina', null, 'Bosnia and Herzegovina'],
    ['property in', null, null],
    ['Београд', '"Београд"', null],
    ['"sea view" Budva -land', '"Budva" "sea view" -land', null],
    ['-land', null, null],
  ])('%s', (typed, text, country) => {
    expect(readTypedText(typed)).toEqual({ text, country });
  });
});

describe('the drawn area', () => {
  it('is read as written, with escaped quotes, and as an outline', () => {
    const area = { south: 41, west: 19, north: 42, east: 20 };
    expect(readArea(AREA)).toEqual({ ok: true, area });
    expect(readArea(AREA.replace(/"/g, '&quot;'))).toEqual({ ok: true, area });
    expect(readArea('{"coordinates":[[[19,41],[20,41],[20,42],[19,41]]]}')).toEqual({ ok: true, area });
    expect(readArea(null)).toEqual({ ok: true, area: null });
  });

  it.each(['nonsense', '{}', '{"_southWest":{"lat":"41","lng":19},"_northEast":{"lat":42,"lng":20}}', AREA.replace('41', '43'), { $gt: 1 }])(
    'is refused when it is not one: %s', (raw) => expect(readArea(raw)).toEqual({ ok: false }),
  );
});

describe('saving', () => {
  const save = (body: Record<string, unknown>) => readNewSavedSearch({ name: ' Coast ', filters: { beds: 2 }, ...body });

  it('keeps what it knows, with the version', () => {
    expect(save({ filters: { beds: 2, maxPrice: null, propertyType: 'any', secret: { $gt: 0 } }, drawnBoundsJSON: AREA.replace(/"/g, '&quot;') })).toEqual({
      ok: true, value: { name: 'Coast', filters: { beds: 2, maxPrice: null, propertyType: 'any' }, drawnBoundsJSON: AREA, criteriaVersion: 2 },
    });
  });

  it.each([
    [{ filters: { beds: { $gt: 0 }, condition: 'new; drop' } }, 'Invalid filters: condition, beds'],
    [{ drawnBoundsJSON: 'here' }, 'Invalid map area'],
    [{ name: { $ne: 1 } }, 'Name and filters are required'],
    [{ filters: undefined }, 'Name and filters are required'],
  ])('refuses %j', (body, error) => expect(save(body)).toEqual({ ok: false, error }));

  it('shows an old search by the same rules, leaving out what cannot be used', () => {
    expect(publicSavedSearch({ name: 'Old', filters: { query: 'Kod &quot;Mira&quot;', beds: 'two' }, drawnBoundsJSON: 'broken' }))
      .toEqual({ name: 'Old', filters: { query: 'Kod "Mira"' }, drawnBoundsJSON: null });
  });
});

describe('listings already shown', () => {
  const id = 'a'.repeat(24);
  it('are the same listing under its public and its stored id', () => {
    expect(hasSeen([encodeId(id)], id)).toBe(true);
    expect(hasSeen([id], id)).toBe(true);
    expect(hasSeen([], id)).toBe(false);
    expect(seenWith([id], [encodeId(id), encodeId('b'.repeat(24)), { $gt: 1 }, 'x'])).toEqual([id, 'b'.repeat(24)]);
  });
});
