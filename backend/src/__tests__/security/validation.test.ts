process.env.SKIP_TEST_DB = 'true';

import { AppError } from '../../shared/http/coded';
import { email, flag, integer, list, number, objectId, oneOf, optional, parseFields, parseNumber, readFields, text } from '../../shared/validation';
import { encodeId } from '../../shared/utils/idObfuscation';

describe('numbers', () => {
  it.each([[12, 12], ['12', 12], [' -3.50 ', -3.5], [0, 0], ['0', 0]])('reads %p', (raw, value) => {
    expect(parseNumber(raw)).toEqual({ ok: true, value });
  });

  it.each([NaN, Infinity, -Infinity, 'Infinity', 'NaN', '', ' ', '1e9', '0x10', '12abc', '1,5', null, undefined, true, [], [5], {}, { $gt: 0 }])(
    'refuses %p', (raw) => { expect(parseNumber(raw).ok).toBe(false); });

  it('keeps bounds, whole numbers and decimals', () => {
    expect(number({ min: 0, max: 100 })(101).ok).toBe(false);
    expect(number({ min: 0 })(-0.01).ok).toBe(false);
    expect(integer({ min: -5 })(-2)).toEqual({ ok: true, value: -2 });
    expect(integer()(2.5).ok).toBe(false);
    expect(integer()(2 ** 60).ok).toBe(false);
    expect(number({ maxDecimals: 2 })(19.99).ok).toBe(true);
    expect(number({ maxDecimals: 2 })(19.999).ok).toBe(false);
    expect(number({ maxDecimals: 2 })(1e-7).ok).toBe(false);
  });
});

describe('fields', () => {
  const shape = { name: text({ max: 20 }), role: oneOf(['buyer', 'agent']), age: optional(integer({ min: 0 })) };

  it('returns only what it was told to read', () => {
    const body = JSON.parse('{"name":" Đorđe ","role":"agent","isSubscribed":true,"__proto__":{"admin":true}}');
    const value = readFields(body, shape);
    expect(value).toEqual({ name: 'Đorđe', role: 'agent' });
    expect(Object.keys(value)).toEqual(['name', 'role']);
  });

  it('names the field it refuses', () => {
    expect(parseFields({ name: { $gt: '' }, role: 'agent' }, shape)).toEqual({ ok: false, field: 'name', reason: 'must be text' });
    expect(() => readFields({ name: 'A', role: 'admin' }, shape)).toThrow(AppError);
  });

  it('reads no field a body only inherits', () => {
    expect(parseFields(Object.create({ name: 'A', role: 'agent' }), shape).ok).toBe(false);
  });

  it('reads ids in both forms, lists, flags and emails', () => {
    const id = 'a1b2c3d4e5f6a7b8c9d0e1f2';
    expect(objectId()(encodeId(id))).toEqual({ ok: true, value: id });
    expect(objectId()({ $ne: null }).ok).toBe(false);
    expect(list(integer(), { max: 2 })([1, 2, 3]).ok).toBe(false);
    expect(flag()('false')).toEqual({ ok: true, value: false });
    expect(email()(' Ana@Example.TEST ')).toEqual({ ok: true, value: 'ana@example.test' });
    expect(email()('a@b').ok).toBe(false);
  });
});
