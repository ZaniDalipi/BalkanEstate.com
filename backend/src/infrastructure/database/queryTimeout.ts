import mongoose from 'mongoose';

const DEFAULT_MS = 30_000;

/** The longest one database operation may run. 0 means no limit; a wrong value means the default. */
export const queryTimeoutMs = (value: string | undefined): number => (value?.trim() && /^\d+$/.test(value.trim()) ? Number(value) : DEFAULT_MS);

/**
 * MongoDB stops a query that takes longer than this, so one slow search cannot
 * hold the database. A query with its own `maxTimeMS` keeps it. Called before
 * the models are used.
 */
export const limitQueryTime = (ms = queryTimeoutMs(process.env.MONGODB_QUERY_TIMEOUT_MS)): void => {
  if (ms <= 0) return;
  mongoose.set('maxTimeMS', ms);
  // Mongoose applies the setting above to queries only, so aggregations get it here.
  mongoose.plugin((schema: mongoose.Schema) => {
    schema.pre('aggregate', function limitAggregation() {
      this.options.maxTimeMS ??= ms;
    });
  });
};
