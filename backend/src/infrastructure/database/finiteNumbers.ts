import mongoose from 'mongoose';

/**
 * Infinity is a number to JavaScript and passes a "min: 0" rule, but no price,
 * area or count is ever infinite. Refused once here for every model.
 */
const castNumber = mongoose.Schema.Types.Number.cast() as (value: unknown) => unknown;

export const refuseEndlessNumbers = (): void => {
  mongoose.Schema.Types.Number.cast((value: unknown) => {
    const result = castNumber(value);
    if (typeof result === 'number' && !Number.isFinite(result)) throw new Error('must be a finite number');
    return result as number;
  });
};
