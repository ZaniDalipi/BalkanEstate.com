export interface SavedSearchLimit { limit: number; /** Pro would allow more; otherwise only deleting one helps. */ proHelps: boolean }

const record = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {});

/** The limit in the server's refusal, or null when saving failed for another reason. */
export const savedSearchLimitFrom = (error: unknown): SavedSearchLimit | null => {
  const { code, details } = record(error);
  const { limit, help } = record(details);
  return code === 'SAVED_SEARCH_LIMIT_REACHED' && typeof limit === 'number' ? { limit, proHelps: help === 'buy_pro' } : null;
};
