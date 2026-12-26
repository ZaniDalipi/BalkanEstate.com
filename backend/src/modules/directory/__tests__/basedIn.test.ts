import { basedAt, basedIn, chosenPlace, isIn, placeInText, type Based } from '../domain/basedIn';
import { placeChoices, type Placed } from '../domain/placeChoices';

const place = (country: string | null, city: string | null = null, cityName = city && city[0].toUpperCase() + city.slice(1)) => ({ country, city, cityName });

describe('where a record is based', () => {
  it.each([
    ['Tiranë', 'Albania', place('AL', 'tirana')],
    ['Тирана', 'AL', place('AL', 'tirana')],
    ['Tirana, Albania', undefined, place('AL', 'tirana')],
    ['Tirana', undefined, place('AL', 'tirana')],
    ['Kavajë', 'Shqipëri', place('AL', 'kavaje', 'Kavajë')],
    ['Albania', undefined, place('AL')],
    ['', 'Kosovo', place('XK')],
    ['Kavajë', undefined, place(null, 'kavaje', 'Kavajë')],
    ['  ', undefined, null],
    [undefined, 'Atlantis', null],
  ])('reads %s / %s', (city, country, expected) => {
    expect(basedIn(city, country)).toEqual(expected);
  });

  it('reads the end of a street address, never the street', () => {
    expect(basedAt('Rruga e Durrësit 5, Tirana, Albania')).toEqual(place('AL', 'tirana'));
    expect(basedAt('Rruga e Durrësit 5')).toBeNull();
  });
});

describe('the place a visitor means', () => {
  const kavaje = basedIn('Kavajë', 'Albania') as Based;

  it.each([
    ['Tirana', place('AL', 'tirana')],
    ['tirane', place('AL', 'tirana')],
    ['Београд', place('RS', 'belgrade')],
    ['in Tirana', place('AL', 'tirana')],
    ['Tirana, Albania', place('AL', 'tirana')],
    ['Novi Sad Serbia', place('RS', 'novi sad', 'Novi Sad')],
    ['North Macedonia', place('MK')],
    ['Srbija', place('RS')],
    ['kavaje', place(null, 'kavaje')],
  ])('reads "%s"', (text, expected) => {
    expect(placeInText(text, [kavaje])).toEqual({ ...expected, cityName: expected.cityName && expect.any(String) });
  });

  it.each(['Tirana Homes', 'luxury', 'me', 'ba', 'Lushnja', '', '  ', '(((', { $ne: 1 }, undefined])('takes %p for text', (text) => {
    expect(placeInText(text, [kavaje])).toBeNull();
  });

  it('ignores a chosen country it does not know, and other things sent in its place', () => {
    expect(chosenPlace('Atlantis', '')).toBeNull();
    expect(chosenPlace({ $ne: 1 }, ['x'])).toBeNull();
    expect(chosenPlace('ME', 'Bar')).toEqual(place('ME', 'bar'));
  });

  it('never takes part of a name for the place', () => {
    expect(isIn(basedIn('Barajevo', 'Serbia') as Based, chosenPlace('', 'Bar') as Based)).toBe(false);
  });
});

describe('the places on offer', () => {
  it('lists only places with someone in them, once each, and counts who a choice would show', () => {
    const at = (id: string, city: string, country: string, serves: string[] = []): Placed => ({
      id, home: basedIn(city, country), serves: serves.flatMap((area) => basedIn(area, country) ?? []),
    });
    expect(placeChoices([
      at('1', 'Tirana', 'Albania', ['Durrës', 'whole coast']),
      at('2', 'Tiranë', 'AL', ['Tirana']),
      at('3', 'Belgrade', 'Serbia'),
      { id: '4', home: null, serves: [] },
    ])).toEqual([
      { code: 'AL', count: 2, cities: [{ name: 'Durrës', count: 1 }, { name: 'Tirana', count: 2 }] },
      { code: 'RS', count: 1, cities: [{ name: 'Belgrade', count: 1 }] },
    ]);
  });
});
