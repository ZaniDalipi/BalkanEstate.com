import { describe, expect, it } from 'vitest';
import { chosenPlace, readCity, withChosen, writeCity, type PlaceChoice } from '../domain/directoryPlaces';

const CHOICES: PlaceChoice[] = [
  { code: 'AL', count: 3, cities: [{ name: 'Durrës', count: 1 }, { name: 'Tirana', count: 2 }] },
  { code: 'RS', count: 1, cities: [{ name: 'Belgrade', count: 1 }] },
];

describe('the place a link asks for', () => {
  it.each([
    [{ country: 'AL', city: 'Tirana' }, { country: 'AL', city: 'Tirana' }],
    [{ country: 'Albania', city: 'durres' }, { country: 'AL', city: 'Durrës' }],
    [{ country: '', city: 'Belgrade' }, { country: 'RS', city: 'Belgrade' }],
    [{ country: 'RS', city: 'Tirana' }, { country: 'RS', city: 'Tirana' }],
    [{ country: '', city: 'Nowhere' }, { country: '', city: 'Nowhere' }],
    [{ country: ' ', city: '' }, { country: '', city: '' }],
  ])('reads %o', (place, expected) => {
    expect(chosenPlace(place, CHOICES)).toEqual(expected);
  });

  it('keeps a place with nobody in it among the choices', () => {
    expect(withChosen(CHOICES, { country: 'GR', city: 'Volos' }).at(-1)).toEqual({ code: 'GR', count: 0, cities: [{ name: 'Volos', count: 0 }] });
    expect(withChosen(CHOICES, { country: 'AL', city: 'Tirana' })).toEqual(CHOICES);
  });

  it('writes a city together with its country, and reads it back', () => {
    expect(readCity(writeCity({ country: 'AL', city: 'Tirana' }), '')).toEqual({ country: 'AL', city: 'Tirana' });
    expect(readCity('', 'AL')).toEqual({ country: 'AL', city: '' });
  });
});
