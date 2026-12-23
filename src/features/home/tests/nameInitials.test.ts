import { describe, expect, it } from 'vitest';
import { nameInitials } from '../domain/nameInitials';

describe('nameInitials', () => {
  it('takes the first letters of the first two words', () => {
    expect(nameInitials('Balkan Estate AI')).toBe('BE');
    expect(nameInitials('  erikson   gjidiaj ')).toBe('EG');
  });

  it('handles one word, non-Latin names and empty input', () => {
    expect(nameInitials('darko')).toBe('D');
    expect(nameInitials('Ђорђе Петровић')).toBe('ЂП');
    expect(nameInitials('')).toBe('?');
  });
});
