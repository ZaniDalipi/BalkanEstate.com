/**
 * Money for billing: integer minor units and basis points only, computed
 * with BigInt. No floating point ever touches an amount that is invoiced.
 */

export interface Money {
  /** Integer minor units (cents). */
  minor: number;
  currency: string;
}

const BP_DENOMINATOR = 10_000n;

const assertMinor = (minor: number): void => {
  if (!Number.isSafeInteger(minor)) throw new RangeError(`Amount must be an integer number of minor units: ${minor}`);
};
const assertBp = (bp: number): void => {
  if (!Number.isInteger(bp) || bp < 0 || bp > 10_000) throw new RangeError(`Rate must be 0–10000 basis points: ${bp}`);
};

/** minor × bp / 10000, rounded half away from zero. */
export function applyBasisPoints(minor: number, bp: number): number {
  assertMinor(minor);
  assertBp(bp);
  const product = BigInt(minor) * BigInt(bp);
  const negative = product < 0n;
  const abs = negative ? -product : product;
  const quotient = abs / BP_DENOMINATOR;
  const remainder = abs % BP_DENOMINATOR;
  const rounded = remainder * 2n >= BP_DENOMINATOR ? quotient + 1n : quotient;
  return Number(negative ? -rounded : rounded);
}

/** Parse a decimal string such as "150000.50" into minor units without floats. */
export function parseDecimalToMinor(value: string): number {
  const match = /^\s*(-)?(\d+)(?:\.(\d{1,2}))?\s*$/.exec(value);
  if (!match) throw new RangeError(`Not a decimal amount: ${value}`);
  const [, sign, whole, frac = ''] = match;
  const minor = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  const result = Number(sign ? -minor : minor);
  assertMinor(result);
  return result;
}

/** Percentage string such as "3" or "2.5" into basis points, without floats. */
export function percentToBasisPoints(value: string): number {
  const match = /^\s*(\d{1,3})(?:\.(\d{1,2}))?\s*$/.exec(value);
  if (!match) throw new RangeError(`Not a percentage: ${value}`);
  const bp = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  assertBp(bp);
  return bp;
}

export function addMinor(...amounts: number[]): number {
  const total = amounts.reduce((sum, a) => {
    assertMinor(a);
    return sum + BigInt(a);
  }, 0n);
  const result = Number(total);
  assertMinor(result);
  return result;
}
