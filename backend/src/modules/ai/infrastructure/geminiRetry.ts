import { apiLogger } from '../../../utils/logger';

const FIRST_DELAY_MS = 2_000;
const FINAL = /API key|API_KEY_INVALID|PERMISSION_DENIED|not found for API version/;
const PASSING = /503|Service Unavailable|timeout|ECONNRESET|ETIMEDOUT/;

interface ProviderError { status?: number; code?: string; message?: string }

/** Overload, rate limit and network trouble pass; a bad key or a bad request does not. */
export const isPassingError = (error: unknown): boolean => {
  const { status, code, message = '' } = (error ?? {}) as ProviderError;
  if ([400, 401, 403].includes(status ?? 0) || FINAL.test(message)) return false;
  return status === 503 || status === 429 || code === 'ECONNRESET' || code === 'ETIMEDOUT' || PASSING.test(message);
};

/** Run again after 2, 4, 8… seconds while the error is one that passes. */
export const retryWithBackoff = async <T>(work: () => Promise<T>, retries = 5, delay = FIRST_DELAY_MS): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    if (retries <= 0 || !isPassingError(error)) throw error;
    apiLogger.warn(`Google AI call failed, next try in ${delay}ms: ${error instanceof Error ? error.message : String(error)}`);
    await new Promise((resolve) => setTimeout(resolve, delay));
    return retryWithBackoff(work, retries - 1, delay * 2);
  }
};
