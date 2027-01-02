import { ALL_PHONE_COUNTRY_CODES } from '@/constants/phoneCountryCodes';
import { exceededPhoneLimit, missedPhoneMinimum, nationalDigits } from './phoneLengths';

/**
 * Parse a full E.164 phone string into { countryCode, localDigits }.
 * Falls back to the first Balkan code (Kosovo) if no match found.
 */
export function parsePhoneValue(fullPhone: string): { countryCode: string; localDigits: string } {
  if (!fullPhone || typeof fullPhone !== 'string') {
    return { countryCode: ALL_PHONE_COUNTRY_CODES[0].code, localDigits: '' };
  }

  const trimmed = fullPhone.trim();

  // Try longest-match first (e.g. +383 before +38)
  const sorted = [...ALL_PHONE_COUNTRY_CODES].sort(
    (a, b) => b.code.length - a.code.length
  );

  for (const cc of sorted) {
    if (trimmed.startsWith(cc.code)) {
      const localDigits = trimmed.slice(cc.code.length).replace(/\D/g, '');
      return { countryCode: cc.code, localDigits };
    }
  }

  const allDigits = trimmed.replace(/\D/g, '');
  return { countryCode: ALL_PHONE_COUNTRY_CODES[0].code, localDigits: allDigits };
}

/**
 * The number as it is saved: "+383" and "044 123 456" make "+38344123456". The 0 of calls inside the country goes,
 * because WhatsApp and Viber need it gone. Empty when no digits were typed, so "no number" can be told from a number.
 */
export function buildFullPhone(countryCode: string, localDigits: string): string {
  const digits = nationalDigits(countryCode, localDigits);
  return digits ? `${countryCode}${digits}` : '';
}

/** What was put into the number field. A whole number, pasted or filled in by the browser, brings its own country. */
export function typedPhone(countryCode: string, typed: string): { countryCode: string; fullPhone: string } {
  const whole = typed.trim().replace(/^00(?=[1-9])/, '+');
  const { countryCode: own, localDigits } = parsePhoneValue(whole);
  return whole.startsWith(own) && localDigits
    ? { countryCode: own, fullPhone: buildFullPhone(own, localDigits) }
    : { countryCode, fullPhone: buildFullPhone(countryCode, typed) };
}

/**
 * Validate a full E.164 phone string.
 * Returns an error string or null when valid.
 */
export function validateFullPhone(
  fullPhone: string,
  required = true,
  t?: (key: string, fallback: string, options?: Record<string, string>) => string
): string | null {
  const tr = t ?? ((_key: string, fallback: string, options: Record<string, string> = {}) =>
    fallback.replace(/{{(\w+)}}/g, (_, name: string) => options[name] ?? ''));

  if (!fullPhone || !fullPhone.replace(/\D/g, '')) {
    return required
      ? tr('auth:validation.phone.required', 'Phone number is required')
      : null;
  }

  const { countryCode, localDigits } = parsePhoneValue(fullPhone);

  if (!/^\d+$/.test(localDigits)) {
    return tr('auth:validation.phone.digitsOnly', 'Phone number must contain only digits');
  }

  // The same limit per country as registration has.
  const max = exceededPhoneLimit(countryCode, localDigits);
  if (max !== null) {
    return tr(
      'auth:validation.phone.tooLong',
      'This number has too many digits. Numbers with {{code}} have at most {{max}}.',
      { code: countryCode, max: String(max) }
    );
  }

  const min = missedPhoneMinimum(countryCode, localDigits);
  if (min !== null) {
    return tr(
      'auth:validation.phone.tooShort',
      'This number has too few digits. Numbers with {{code}} have at least {{min}}.',
      { code: countryCode, min: String(min) }
    );
  }

  return null;
}
