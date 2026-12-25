/** The seconds the server asks to wait, when an error is a "too many attempts" answer. */
export const retryAfterOf = (error: unknown): number | null => {
  if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 'RATE_LIMITED') return null;
  const details: unknown = 'details' in error ? error.details : null;
  if (typeof details !== 'object' || details === null || !('retryAfter' in details)) return null;
  const seconds = details.retryAfter;
  return typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
};

export const secondsLeft = (until: number, now: number): number => Math.max(0, Math.ceil((until - now) / 1000));

/** 299 → "4:59"; an hour and more → "1:05:09". */
export const formatWait = (seconds: number): string => {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}` : `${minutes}:${pad(seconds % 60)}`;
};
