import { apiLogger } from '../utils/logger';

const errorText = (e: unknown): string => {
  const err = e as { status?: unknown; message?: unknown } | null;
  return `${err?.status ?? ''} ${err?.message ?? String(e)}`.toLowerCase();
};

/** True when the error says the model itself is gone (retired, renamed, unsupported). */
export const isModelGone = (e: unknown): boolean => {
  const text = errorText(e);
  return (e as { status?: unknown } | null)?.status === 404 || text.includes('not found') ||
    text.includes('not supported') || text.includes('deprecated') || text.includes('no longer available');
};

/**
 * Run `call` with each model in turn until one is not retired. Any other error
 * (quota, bad key, bad request) is thrown at once: another model won't fix it.
 */
export async function withModelFallback<T>(
  models: readonly string[],
  call: (model: string) => Promise<T>,
): Promise<T> {
  let lastError: unknown = new Error('No Gemini model configured');
  for (const model of models) {
    try {
      return await call(model);
    } catch (e) {
      lastError = e;
      if (!isModelGone(e)) throw e;
      apiLogger.warn(`Gemini model ${model} is unavailable, trying the next one: ${errorText(e)}`);
    }
  }
  throw lastError;
}

