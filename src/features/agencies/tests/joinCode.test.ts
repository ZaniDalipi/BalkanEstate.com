import { describe, expect, it } from 'vitest';
import { blocksSubmit, checkJoinCode, detectJoinCodeType, joinCodeMaxLength } from '@/src/features/agencies/domain/joinCode';

describe('joinCode', () => {
  it('detects an invitation by its AGY- prefix', () => {
    expect(detectJoinCodeType('agy-12')).toBe('invitation');
    expect(detectJoinCodeType('ABC-12')).toBe('coupon');
    expect([joinCodeMaxLength('invitation'), joinCodeMaxLength('coupon')]).toEqual([18, 12]);
  });

  it('checks coupons while typing', () => {
    expect(checkJoinCode('  ', 'coupon')).toEqual({ valid: false, hint: null, status: null });
    expect(checkJoinCode('ab', 'coupon')).toEqual({ valid: false, hint: 'couponTyping', status: 'typing' });
    expect(checkJoinCode('ABCDEFGHIJKL', 'coupon')).toEqual({ valid: false, hint: 'couponInvalid', status: 'invalid' });
    expect(checkJoinCode('abc-12345678', 'coupon')).toEqual({ valid: true, hint: 'couponValid', status: 'valid' });
  });

  it('checks invitations, where a well-formed 17-character code still reads as typing', () => {
    expect(checkJoinCode('AGY-ABC123-DEF456', 'invitation').hint).toBe('invitationTyping');
    expect(checkJoinCode('AGY-ABC123-DEF4567', 'invitation').hint).toBe('invitationInvalid');
  });

  it('blocks sending a bad format only at full length', () => {
    expect(blocksSubmit(checkJoinCode('AB', 'coupon'), 'AB', 'coupon')).toBe(false);
    expect(blocksSubmit(checkJoinCode('ABCDEFGHIJKL', 'coupon'), 'ABCDEFGHIJKL', 'coupon')).toBe(true);
    expect(blocksSubmit(checkJoinCode('ABC-12345678', 'coupon'), 'ABC-12345678', 'coupon')).toBe(false);
  });
});
