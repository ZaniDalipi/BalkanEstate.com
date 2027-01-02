/**
 * Money is counted in whole minor units (cents) wherever it is compared,
 * added or discounted, so no rounding error can change what somebody pays.
 */

export const toMinor = (amount: number): number => {
  if (!Number.isFinite(amount) || amount < 0) throw new RangeError('An amount must be a finite number of at least 0');
  const minor = Math.round(amount * 100);
  if (!Number.isSafeInteger(minor)) throw new RangeError('The amount is too large');
  return minor;
};

export const fromMinor = (minor: number): number => minor / 100;
