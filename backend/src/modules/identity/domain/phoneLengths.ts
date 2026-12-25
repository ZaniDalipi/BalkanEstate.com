/**
 * The most digits a phone number has after its country code, without the leading 0 of calls inside the country.
 * The website has the same list (constants/phoneLengths.ts); a test there holds the two together.
 */
const CODES_BY_MAX_DIGITS: Record<number, readonly string[]> = {
  8: ['+383', '+389', '+382', '+386', '+973', '+506', '+357', '+45', '+372', '+852', '+965', '+371', '+961', '+370', '+356', '+373', '+47', '+968', '+974', '+65'],
  9: ['+355', '+387', '+385', '+359', '+40', '+93', '+61', '+375', '+32', '+56', '+420', '+33', '+233', '+36', '+354', '+353', '+972', '+962', '+254', '+352', '+212', '+31', '+51', '+48', '+351', '+966', '+421', '+27', '+34', '+46', '+41', '+66', '+380', '+971'],
  10: ['+381', '+30', '+880', '+1', '+57', '+20', '+358', '+91', '+98', '+964', '+81', '+7', '+82', '+60', '+52', '+64', '+234', '+92', '+63', '+90', '+44', '+58', '+84'],
  11: ['+54', '+55', '+86', '+49', '+39'],
  12: ['+62'],
  13: ['+43'],
};

export const PHONE_MAX_DIGITS: Readonly<Record<string, number>> = Object.fromEntries(
  Object.entries(CODES_BY_MAX_DIGITS).flatMap(([max, codes]) => codes.map((code) => [code, Number(max)])),
);

/** Italian numbers keep their 0 abroad; everywhere else in the list it is dropped. */
const KEEPS_ZERO = '+39';

/** Whether "+38344123456" has more digits than numbers of its country. No country code begins with another one, and one that is not listed is not judged. */
export const isTooLongForCountry = (phone: string): boolean => {
  const code = Object.keys(PHONE_MAX_DIGITS).find((candidate) => phone.startsWith(candidate));
  if (code === undefined) return false;
  const digits = phone.slice(code.length);
  return (code === KEEPS_ZERO ? digits : digits.replace(/^0/, '')).length > PHONE_MAX_DIGITS[code];
};
