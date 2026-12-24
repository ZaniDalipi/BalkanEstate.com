import mongoose from 'mongoose';

export type Id = mongoose.Types.ObjectId | string;

export const LIVE = { $exists: false } as const;

/** Unit numbers sort naturally ("2" before "10"). */
export const NUMERIC_COLLATION = { locale: 'en', numericOrdering: true } as const;
