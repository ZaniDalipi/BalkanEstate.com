import { GoogleGenAI } from '@google/genai';
import { apiLogger } from '../../../../infrastructure/logging/logger';

let ai: GoogleGenAI | null = null;

export const getAI = (): GoogleGenAI => {
  if (!ai) {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_AI_API_KEY is not configured');
    }
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'Referer': process.env.FRONTEND_URL || 'https://balkanestateai.com',
        },
      },
    });
  }
  return ai;
};

// Retry configuration for handling 503 and other transient errors
const MAX_RETRIES = 5;

const INITIAL_DELAY = 2000;

// 2 seconds

/**
 * Retry wrapper for Gemini API calls with exponential backoff
 * Handles 503 errors and other transient failures
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = MAX_RETRIES,
  delay = INITIAL_DELAY
): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    // Never retry auth/config errors — they won't resolve on retry
    const isNonRetryable =
      error?.status === 400 ||
      error?.status === 401 ||
      error?.status === 403 ||
      error?.message?.includes('API key') ||
      error?.message?.includes('API_KEY_INVALID') ||
      error?.message?.includes('PERMISSION_DENIED') ||
      error?.message?.includes('not found for API version');

    if (isNonRetryable) {
      throw error;
    }

    // Check if error is retryable (503, network errors, rate limits)
    const isRetryable =
      error?.status === 503 ||
      error?.status === 429 ||
      error?.code === 'ECONNRESET' ||
      error?.code === 'ETIMEDOUT' ||
      error?.message?.includes('503') ||
      error?.message?.includes('Service Unavailable') ||
      error?.message?.includes('timeout') ||
      error?.message?.includes('ECONNRESET') ||
      error?.message?.includes('ETIMEDOUT');

    if (!isRetryable || retries <= 0) {
      throw error;
    }

    apiLogger.warn(`Gemini API call failed, retrying in ${delay}ms... (${MAX_RETRIES - retries + 1}/${MAX_RETRIES})`);
    apiLogger.warn(`Error: ${error?.message || String(error)}`);
    await new Promise(resolve => setTimeout(resolve, delay));

    // Exponential backoff: double the delay for next retry
    return retryWithBackoff(fn, retries - 1, delay * 2);
  }
}
