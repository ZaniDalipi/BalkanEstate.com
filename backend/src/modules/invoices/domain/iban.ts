/** Without spaces, in capitals. */
export const plainIban = (raw: string): string => raw.replace(/\s+/g, '').toUpperCase();

/** The check digits of every IBAN: a single wrong or swapped digit is found. */
export const isIban = (raw: string): boolean => {
  const iban = plainIban(raw);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const digits = `${iban.slice(4)}${iban.slice(0, 4)}`.replace(/[A-Z]/g, (letter) => String(letter.charCodeAt(0) - 55));
  return [...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1;
};

export const readableIban = (iban: string): string => plainIban(iban).replace(/(.{4})(?=.)/g, '$1 ');
