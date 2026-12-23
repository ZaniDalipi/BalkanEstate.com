const whole = (raw: unknown, fallback: number): number => {
  const value = Math.floor(Number(raw));
  return Number.isFinite(value) && value >= 1 ? value : fallback;
};

export interface Paging {
  page: number;
  limit: number;
  skip: number;
}

/** The page asked for; anything unusable falls back rather than failing. */
export function pagingOf(query: Record<string, unknown>, defaultLimit: number, maxLimit = 100): Paging {
  const limit = Math.min(whole(query.limit, defaultLimit), maxLimit);
  // Far past any real list, and safe to hand to the database.
  const page = Math.min(whole(query.page, 1), 100_000);
  return { page, limit, skip: (page - 1) * limit };
}
