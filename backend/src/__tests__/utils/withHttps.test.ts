import { withHttps } from '../../shared/utils/withHttps';
import { parseAuction } from '../../modules/visits/domain/auctionRules';

describe('withHttps', () => {
  it('fills in https:// when the scheme is missing', () => {
    expect(withHttps('bank.com/auction/1')).toBe('https://bank.com/auction/1');
    expect(withHttps('  www.bank.com ')).toBe('https://www.bank.com');
    expect(withHttps('//bank.com')).toBe('https://bank.com');
    expect(withHttps('localhost:3000/a')).toBe('https://localhost:3000/a');
  });
  it('keeps http(s) and leaves other schemes for the http(s) check to refuse', () => {
    expect(withHttps('https://bank.com')).toBe('https://bank.com');
    expect(withHttps('HTTP://bank.com')).toBe('HTTP://bank.com');
    expect(withHttps('javascript:alert(1)')).toBe('javascript:alert(1)');
    expect(withHttps('')).toBe('');
  });
  it('lets an auction be saved with a link typed without https', () => {
    const r = parseAuction({ startsAt: new Date(Date.now() + 5 * 86_400_000).toISOString(), mode: 'online', url: 'bank.com/a/1' }, new Date());
    expect(r).toEqual(expect.objectContaining({ ok: true, value: expect.objectContaining({ url: 'https://bank.com/a/1' }) }));
    expect(parseAuction({ startsAt: new Date(Date.now() + 5 * 86_400_000).toISOString(), mode: 'online', url: 'javascript:alert(1)' }, new Date()).ok).toBe(false);
  });
});
