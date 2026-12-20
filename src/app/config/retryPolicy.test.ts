import { describe, expect, it } from 'vitest';
import { errorStatus, shouldRetryMutation, shouldRetryQuery } from './retryPolicy';

describe('retryPolicy', () => {
  it('reads the status from httpClient and axios-shaped errors', () => {
    expect(errorStatus({ statusCode: 429 })).toBe(429);
    expect(errorStatus({ response: { status: 404 } })).toBe(404);
    expect(errorStatus(new Error('Failed to fetch'))).toBeNull();
    expect(errorStatus(null)).toBeNull();
  });

  it('never retries a rate-limited request', () => {
    expect(shouldRetryQuery(0, { statusCode: 429 })).toBe(false);
    expect(shouldRetryMutation(0, { statusCode: 429 })).toBe(false);
  });

  it('does not retry other client errors', () => {
    for (const statusCode of [400, 401, 403, 404]) {
      expect(shouldRetryQuery(0, { statusCode })).toBe(false);
    }
  });

  it('retries server and network errors a limited number of times', () => {
    expect(shouldRetryQuery(0, { statusCode: 503 })).toBe(true);
    expect(shouldRetryQuery(2, new Error('Failed to fetch'))).toBe(true);
    expect(shouldRetryQuery(3, { statusCode: 503 })).toBe(false);
    expect(shouldRetryMutation(0, { statusCode: 500 })).toBe(true);
    expect(shouldRetryMutation(1, { statusCode: 500 })).toBe(false);
  });
});
