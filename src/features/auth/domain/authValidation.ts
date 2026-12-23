import { checkPasswordRequirements, findSequentialCharacters, getCommonPasswordMatch } from './passwordRules';

/** A translator: the key, its English text, and values to put in it. */
export type Translate = (key: string, defaultValue?: string, options?: Record<string, string>) => string;

/** Without a translator, the English text. */
const english: Translate = (key, defaultValue) => defaultValue || key;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Why the email can't be used, or null. */
export function validateEmail(email: string, t: Translate = english): string | null {
  if (!email.trim()) return t('auth:validation.email.required', 'Please enter your email address');
  if (!EMAIL.test(email)) return t('auth:validation.email.invalid', 'Please enter a valid email address');
  return null;
}

/** The digits of a phone number as typed (spaces, dashes and brackets dropped). */
export const phoneDigits = (phoneNumber: string): string => phoneNumber.replace(/[\s\-()]/g, '');

/** Why the phone number can't be used, or null. It is required. */
export function validatePhone(countryCode: string, phoneNumber: string, t: Translate = english): string | null {
  if (!phoneNumber.trim()) return t('auth:validation.phone.required', 'Phone number is required');
  if (!countryCode) return t('auth:validation.phone.selectCountryCode', 'Please select a country code');
  const digits = phoneDigits(phoneNumber);
  if (!/^\d+$/.test(digits)) return t('auth:validation.phone.digitsOnly', 'Phone number must contain only digits');
  if (digits.length < 6 || digits.length > 12) {
    return t('auth:validation.phone.invalidLength', 'Phone number must be between 6 and 12 digits');
  }
  return null;
}

/** The first rule a new password breaks, named, or null. */
export function validatePassword(password: string, t: Translate = english): string | null {
  const r = checkPasswordRequirements(password);
  if (!r.minLength) return t('auth:validation.password.minLength', 'Password must be at least 8 characters long.');
  if (!r.hasUppercase) return t('auth:validation.password.hasUppercase', 'Password must contain at least one uppercase letter.');
  if (!r.hasLowercase) return t('auth:validation.password.hasLowercase', 'Password must contain at least one lowercase letter.');
  if (!r.hasNumber) return t('auth:validation.password.hasNumber', 'Password must contain at least one number.');
  if (!r.hasSpecialChar) return t('auth:validation.password.hasSpecialChar', 'Password must contain at least one special character.');
  if (!r.noSequential) {
    const match = findSequentialCharacters(password);
    return match
      ? t('auth:validation.password.sequentialWithMatch', 'Password contains sequential characters "{{match}}". Avoid sequences like 123, abc, or qwe.', { match })
      : t('auth:validation.password.sequential', 'Password should not contain sequential characters (like 123, abc).');
  }
  if (!r.notCommon) {
    const match = getCommonPasswordMatch(password);
    return match
      ? t('auth:validation.password.commonWithMatch', 'Password contains a common pattern "{{match}}". Please avoid common words and phrases.', { match })
      : t('auth:validation.password.common', 'Password is too common. Please choose a more unique password.');
  }
  return null;
}
