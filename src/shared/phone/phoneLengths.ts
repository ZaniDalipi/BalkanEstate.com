/**
 * The most digits a phone number has after its country code, without the leading 0 of calls inside the country.
 * From the countries' numbering plans. The server keeps the same list (backend/src/modules/identity/domain/phoneLengths.ts);
 * phoneLengths.test.ts holds the two together.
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

const DEFAULT_MIN_DIGITS = 6;
/** The fewest digits where we sell; elsewhere DEFAULT_MIN_DIGITS is enough to catch a number that is not finished. */
export const PHONE_MIN_DIGITS: Readonly<Record<string, number>> = {
    '+383': 8, '+355': 8, '+381': 8, '+389': 8, '+387': 8, '+382': 8, '+385': 8, '+386': 8, '+359': 8, '+40': 9, '+30': 10,
};

/** Italian numbers keep their 0 abroad; everywhere else in the list it is dropped. */
const KEEPS_ZERO = '+39';

/** The digits as they follow the country code: "044 123 456" in Kosovo is 44123456. */
export const nationalDigits = (countryCode: string, typed: string): string => {
    const digits = typed.replace(/\D/g, '');
    return countryCode === KEEPS_ZERO ? digits : digits.replace(/^0/, '');
};

/** The limit when the number is longer than the country's numbers can be; null when it is not. */
export const exceededPhoneLimit = (countryCode: string, typed: string): number | null => {
    const max = PHONE_MAX_DIGITS[countryCode];
    return max !== undefined && nationalDigits(countryCode, typed).length > max ? max : null;
};

/** The fewest digits the country's numbers have, when this one has fewer; null when it has enough. */
export const missedPhoneMinimum = (countryCode: string, typed: string): number | null => {
    const min = PHONE_MIN_DIGITS[countryCode] ?? DEFAULT_MIN_DIGITS;
    return nationalDigits(countryCode, typed).length < min ? min : null;
};
