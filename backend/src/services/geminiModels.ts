import { apiLogger } from '../utils/logger';

/**
 * Which Gemini models to use, and what to do when Google retires one.
 *
 * Google shuts text models down on a fixed date (gemini-1.5-flash, then
 * gemini-2.5-flash on 1 Dec 2026); a call to a retired model fails with a 404 /
 * "no longer available". Every text feature still on Gemini (AI search, search
 * names, valuations, city market data) asks the models below in order, so one
 * retirement no longer takes them all down. GEMINI_TEXT_MODEL puts a model of
 * your choice first without a code deploy.
 */
export const GEMINI_TEXT_MODELS: string[] = [
  process.env.GEMINI_TEXT_MODEL,
  'gemini-3.5-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
].filter((m, i, all): m is string => !!m && all.indexOf(m) === i);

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

/** withModelFallback over the text models. */
export const withTextModel = <T>(call: (model: string) => Promise<T>): Promise<T> =>
  withModelFallback(GEMINI_TEXT_MODELS, call);
