import { describe, expect, it } from 'vitest';
import { asksStoreys, parseStoreys } from '../domain/unitStoreys';

describe('unit storeys', () => {
  it('reads an empty field as not given and a whole number from 1 to 10 as storeys', () => {
    expect(parseStoreys('')).toEqual({ ok: true });
    expect(parseStoreys(' 2 ')).toEqual({ ok: true, value: 2 });
    expect(parseStoreys('10')).toEqual({ ok: true, value: 10 });
  });

  it('refuses fractions, words and numbers out of range', () => {
    expect(parseStoreys('1.5')).toEqual({ ok: false, error: 'integer' });
    expect(parseStoreys('two')).toEqual({ ok: false, error: 'integer' });
    expect(parseStoreys('0')).toEqual({ ok: false, error: 'storeysRange' });
    expect(parseStoreys('11')).toEqual({ ok: false, error: 'storeysRange' });
  });

  it('asks for storeys in a zone and for house-like types only', () => {
    expect(asksStoreys('apartment', true)).toBe(true);
    expect(asksStoreys('villa', false)).toBe(true);
    expect(asksStoreys('townhouse', false)).toBe(true);
    expect(asksStoreys('apartment', false)).toBe(false);
    expect(asksStoreys('parking', false)).toBe(false);
  });
});
