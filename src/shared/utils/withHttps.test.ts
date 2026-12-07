import { describe, expect, it } from 'vitest';
import { withHttps } from './validation';

describe('withHttps', () => {
  it('fills in https:// when the scheme is missing', () => {
    expect(withHttps('bank.com/auction/1')).toBe('https://bank.com/auction/1');
    expect(withHttps(' www.bank.com ')).toBe('https://www.bank.com');
    expect(withHttps('//bank.com')).toBe('https://bank.com');
  });
  it('keeps http(s) and leaves other schemes for the http(s) check to refuse', () => {
    expect(withHttps('http://bank.com')).toBe('http://bank.com');
    expect(withHttps('javascript:alert(1)')).toBe('javascript:alert(1)');
    expect(withHttps('')).toBe('');
  });
});
