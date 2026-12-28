import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';
import { TOUR_PROBLEM_TEXT, problemOfRefusal } from '../domain/tourProblems';

type Tree = { [key: string]: string | Tree };
const read = (lang: string): Tree => JSON.parse(readFileSync(resolve(__dirname, '../../../i18n/locales', lang, 'virtualTour.json'), 'utf8'));
const flat = (tree: Tree, at = ''): [string, string][] => Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[at + k, v] as [string, string]] : flat(v, `${at}${k}.`)));
const slots = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort();

describe('the tour’s words', () => {
  const english = flat(read('en'));
  it('has a text for every problem', () => {
    expect(read('en').problems).toEqual(TOUR_PROBLEM_TEXT);
  });
  for (const lang of ['sq', 'bs', 'hr', 'me', 'sr', 'mk', 'bg', 'el', 'ro']) {
    it(`are all in ${lang}, with the same placeholders`, () => {
      const own = new Map(flat(read(lang)));
      expect([...own.keys()].sort()).toEqual(english.map(([k]) => k).sort());
      for (const [key, text] of english) expect(slots(own.get(key)!), key).toEqual(slots(text));
    });
  }
  it('reads a refusal by its code, else by what kind of failure it was', () => {
    expect(problemOfRefusal({ code: 'PANORAMA_SHAPE', status: 400 })).toBe('shape');
    expect(problemOfRefusal({ status: 429 })).toBe('tooMany');
    expect(problemOfRefusal({ network: true })).toBe('offline');
    expect(problemOfRefusal({ code: 'WHAT', status: 500 })).toBe('server');
  });
});
