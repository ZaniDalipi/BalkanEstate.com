import { exceededPhoneLimit, nationalDigits } from '@/constants/phoneLengths';

type Translate = (key: string, defaultValue?: string, options?: Record<string, string>) => string;

const MIN_DIGITS = 6;

/** What is wrong with the phone number of a new account, or null. */
export const validatePhone = (countryCode: string, typed: string, t: Translate): string | null => {
  if (!typed.trim()) return t('auth:validation.phone.required', 'Phone number is required');
  if (!countryCode) return t('auth:validation.phone.selectCountryCode', 'Please select a country code');
  if (!/^\d+$/.test(typed.replace(/[\s\-()]/g, ''))) return t('auth:validation.phone.digitsOnly', 'Phone number must contain only digits');

  const max = exceededPhoneLimit(countryCode, typed);
  if (max !== null) {
    return t('auth:validation.phone.tooLong', 'This number has too many digits. Numbers with {{code}} have at most {{max}}.', { code: countryCode, max: String(max) });
  }
  if (nationalDigits(countryCode, typed).length < MIN_DIGITS) {
    return t('auth:validation.phone.invalidLength', 'Phone number must be between 6 and 12 digits');
  }
  return null;
};

/** The number with its country code, as the server wants it; empty when none was typed. */
export const fullPhoneNumber = (countryCode: string, typed: string): string => {
  const digits = nationalDigits(countryCode, typed);
  return digits ? `${countryCode}${digits}` : '';
};
