
/**
 * Parse pagination query params with defaults and clamping.
 * Default: page=1, limit=20, max limit=100.
 */
export const parsePagination = (query: any): { page: number; limit: number; skip: number } => {
  const page = Math.max(1, parseInt(query.page as string, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit as string, 10) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Format a duration in milliseconds into a human-readable response time string.
 * Returns '-' if no data is available.
 */
export const formatResponseTime = (ms: number | undefined): string => {
  if (!ms || ms <= 0) return '-';
  const minutes = ms / (1000 * 60);
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} hr`;
  const days = hours / 24;
  return `${Math.round(days)} day${Math.round(days) !== 1 ? 's' : ''}`;
};
