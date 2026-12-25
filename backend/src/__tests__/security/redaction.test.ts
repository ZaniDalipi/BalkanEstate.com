process.env.SKIP_TEST_DB = 'true';

import { isSensitiveKey, redact, redactText } from '../../infrastructure/security/redaction';
import { scrubErrorReport } from '../../infrastructure/security/scrubErrorReport';

// Built at run time so no secret-looking text stands in the repository.
const fake = {
  google: `AIza${'a1B2'.repeat(9)}`,
  anthropic: `sk-${'ant-x'.repeat(6)}`,
  jwt: `eyJ${'a'.repeat(20)}.${'b'.repeat(20)}.${'c'.repeat(20)}`,
};

describe('redaction', () => {
  it.each(Object.entries(fake))('removes a %s key from any text', (_name, key) => {
    expect(redactText(`Request to provider failed for ${key} today`)).not.toContain(key);
  });

  it('keeps the host of an address but not its user, password or key', () => {
    expect(redactText('mongodb+srv://bob:hunter2@db.example.test/x')).toBe('mongodb+srv://[REDACTED]@db.example.test/x');
    expect(redactText('GET https://maps.test/v1?key=abcdef&q=Zagreb')).toBe('GET https://maps.test/v1?key=[REDACTED]&q=Zagreb');
  });

  it('hides values by their key at any depth and leaves the rest', () => {
    expect(redact({ user: { newPassword: 'a', city: 'Šibenik', nested: [{ 'x-api-key': 'b' }] } }))
      .toEqual({ user: { newPassword: '[REDACTED]', city: 'Šibenik', nested: [{ 'x-api-key': '[REDACTED]' }] } });
  });

  it('survives cycles, errors and dates without changing the original', () => {
    const value: Record<string, unknown> = { at: new Date(0), error: new Error('password=abc') };
    value.self = value;
    expect(redact(value)).toEqual({ at: '1970-01-01T00:00:00.000Z', error: { name: 'Error', message: '[REDACTED]' }, self: '[CIRCULAR]' });
    expect((value.error as Error).message).toBe('password=abc');
  });

  it('knows sensitive names however they are written', () => {
    expect(['Set-Cookie', 'refresh_token', 'apiKey', 'ss1'].every(isSensitiveKey)).toBe(true);
    expect(['city', 'price', 'description'].some(isSensitiveKey)).toBe(false);
  });
});

describe('error reports', () => {
  it('leave without body, cookies, query, email or secrets', () => {
    const report = scrubErrorReport({
      type: undefined,
      request: { method: 'POST', url: 'https://api.test/reset?token=abc', data: { password: 'p' }, cookies: { a: 'b' }, query_string: 'token=abc', headers: { Cookie: 'x', 'user-agent': 'Test' } },
      user: { id: '1', email: 'person@example.test', ip_address: '1.2.3.4' },
      exception: { values: [{ type: 'Error', value: `failed with ${fake.google}` }] },
      extra: { token: 'abc', step: 'save' },
    });
    expect(report.request).toEqual({ method: 'POST', url: 'https://api.test/reset', headers: { 'user-agent': 'Test' } });
    expect(report.user).toEqual({ id: '1' });
    expect(report.extra).toEqual({ token: '[REDACTED]', step: 'save' });
    expect(JSON.stringify(report)).not.toContain(fake.google);
  });
});
