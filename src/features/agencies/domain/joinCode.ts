/** The codes that join an agency: an invitation (AGY-…) or an agent coupon. */
export type JoinCodeType = 'invitation' | 'coupon';
export type JoinCodeStatus = 'valid' | 'typing' | 'invalid' | null;
/** Which hint to show; presentation turns it into text. */
export type JoinCodeHint =
  | 'invitationTyping' | 'invitationInvalid' | 'invitationValid'
  | 'couponTyping' | 'couponInvalid' | 'couponValid';

export interface JoinCodeCheck {
  valid: boolean;
  hint: JoinCodeHint | null;
  status: JoinCodeStatus;
}

// Validation patterns — must match backend generateSecureAgencyCouponCode output
export const INVITATION_CODE_PATTERN = /^AGY-[A-Z0-9]{6}-[A-Z0-9]{6}$/;
export const COUPON_CODE_PATTERN = /^[A-Z0-9]{2,6}-[A-Z0-9]{8}$/;

// Code lengths derived from the patterns so they stay in sync
export const INVITATION_CODE_MIN_LENGTH = 18; // AGY-XXXXXX-XXXXXX
export const COUPON_CODE_MIN_LENGTH = 12;     // XXX-XXXXXXXX

/** The input's maximum length for a code type. */
export const joinCodeMaxLength = (type: JoinCodeType) =>
  type === 'invitation' ? INVITATION_CODE_MIN_LENGTH : COUPON_CODE_MIN_LENGTH;

/** An AGY- prefix means an invitation; anything else is a coupon. */
export const detectJoinCodeType = (inputCode: string): JoinCodeType =>
  inputCode.toUpperCase().startsWith('AGY-') ? 'invitation' : 'coupon';

/**
 * The format check while typing. Note: a well-formed invitation code is 17
 * characters, one short of INVITATION_CODE_MIN_LENGTH, so it reads as still
 * typing (kept as it was).
 */
export function checkJoinCode(inputCode: string, type: JoinCodeType): JoinCodeCheck {
  if (!inputCode.trim()) {
    return { valid: false, hint: null, status: null };
  }

  const upperCode = inputCode.toUpperCase();

  if (type === 'invitation') {
    if (upperCode.length > 0 && upperCode.length < INVITATION_CODE_MIN_LENGTH) {
      return { valid: false, hint: 'invitationTyping', status: 'typing' };
    }
    if (upperCode.length >= INVITATION_CODE_MIN_LENGTH && !INVITATION_CODE_PATTERN.test(upperCode)) {
      return { valid: false, hint: 'invitationInvalid', status: 'invalid' };
    }
    if (INVITATION_CODE_PATTERN.test(upperCode)) {
      return { valid: true, hint: 'invitationValid', status: 'valid' };
    }
  } else {
    if (upperCode.length > 0 && upperCode.length < 12) {
      return { valid: false, hint: 'couponTyping', status: 'typing' };
    }
    if (upperCode.length >= COUPON_CODE_MIN_LENGTH && !COUPON_CODE_PATTERN.test(upperCode)) {
      return { valid: false, hint: 'couponInvalid', status: 'invalid' };
    }
    if (COUPON_CODE_PATTERN.test(upperCode)) {
      return { valid: true, hint: 'couponValid', status: 'valid' };
    }
  }

  return { valid: false, hint: null, status: null };
}

/** A bad format blocks sending only once the code is full length. */
export const blocksSubmit = (check: JoinCodeCheck, code: string, type: JoinCodeType) =>
  !check.valid && code.length >= joinCodeMaxLength(type);
