// HTTP Client with automatic token refresh
// Core HTTP client used by all feature API modules

import { API_URL } from './config';
import { tokenService, hasLikelyValidSession } from './tokenService';
import {
  generateResponseKey,
  decryptResponse,
  invalidatePublicKey,
  isEncryptedPayload,
  type ResponseKeyInfo,
} from './payloadEncryption';
import { checkResponseInDevelopment } from './contractChecks/checkResponseInDevelopment';

/**
 * Read the CSRF token from the __csrf cookie set by the backend.
 * Used for double-submit cookie CSRF protection: the value must be
 * included in the X-CSRF-Token header on every mutation request.
 */
export const getCsrfToken = (): string | undefined => {
  const match = document.cookie.match(/(?:^|;\s*)__csrf=([^;]*)/);
  return match ? match[1] : undefined;
};

/** Return the X-CSRF-Token header object (empty if cookie not set). */
export const csrfHeaders = (): Record<string, string> => {
  const t = getCsrfToken();
  return t ? { 'X-CSRF-Token': t } : {};
};

/** HTTP methods that mutate state and require a CSRF token */
const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Ensure the __csrf cookie is set before sending a mutation.
 * The cookie is set by the backend on any GET response. If it's
 * absent (first visit, expired, cleared), one GET to /health
 * bootstraps it so subsequent POSTs pass CSRF validation.
 */
let _csrfBootstrap: Promise<void> | null = null;
export const ensureCsrfToken = (): Promise<void> => {
  if (getCsrfToken()) return Promise.resolve();
  if (!_csrfBootstrap) {
    _csrfBootstrap = fetch(`${API_URL}/health`, { credentials: 'include' })
      .catch(() => {/* ignore errors — worst case CSRF header is absent */})
      .finally(() => { _csrfBootstrap = null; }) as Promise<void>;
  }
  return _csrfBootstrap;
};

/** Fields the server's JSON error body may carry. */
interface ErrorBody {
  message?: string;
  code?: string | null;
}

/** Error thrown for a non-2xx answer: read `statusCode` (and `code`), never the message text. */
const httpError = (message: string, statusCode: number, body: ErrorBody, withDetails = true): Error =>
  Object.assign(new Error(message), withDetails
    ? { code: body.code || null, statusCode, details: body }
    : { statusCode });

export interface RequestOptions {
  method?: string;
  /** Sent as JSON. */
  body?: unknown;
  headers?: Record<string, string>;
  requiresAuth?: boolean;
  /** Encrypt the server response (only use for sensitive endpoints like auth, profile) */
  encryptResponse?: boolean;
  /** Cancels the request (TanStack Query passes one to every queryFn). */
  signal?: AbortSignal;
}

// Refresh the access token using the refresh token (sent via httpOnly cookie)
const refreshAccessToken = async (): Promise<string | null> => {
  // Skip the network call if the session hint has expired —
  // the httpOnly cookie is almost certainly gone too, and the
  // request would just produce a noisy 400 in the console.
  if (!hasLikelyValidSession()) {
    return null;
  }

  try {
    const response = await fetch(`${API_URL}/auth/refresh-token`, {
      method: 'POST',
      credentials: 'include', // Sends httpOnly cookie automatically
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    if (data.accessToken) {
      tokenService.setAccessToken(data.accessToken);
      // Refresh token is handled via httpOnly cookie set by the backend.
      return data.accessToken;
    }

    return null;
  } catch {
    return null;
  }
};

// Main API request function
export const apiRequest = async <T>(
  endpoint: string,
  options: RequestOptions = {},
  retryCount = 0
): Promise<T> => {
  const { method = 'GET', body, headers = {}, requiresAuth = false, encryptResponse: shouldEncrypt = false, signal } = options;

  // Only generate response encryption key for sensitive endpoints
  let keyInfo: ResponseKeyInfo | null = null;
  if (shouldEncrypt) {
    keyInfo = await generateResponseKey();
  }

  // Ensure the CSRF cookie is present before any mutation
  if (MUTATION_METHODS.has(method)) {
    await ensureCsrfToken();
  }

  // Include CSRF token on mutation requests (double-submit cookie pattern)
  const csrfHeaders: Record<string, string> = {};
  if (MUTATION_METHODS.has(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      csrfHeaders['X-CSRF-Token'] = csrfToken;
    }
  }

  const config: RequestInit = {
    method,
    signal,
    credentials: 'include', // Send httpOnly cookies (refresh token)
    // A signed-in read is often a read-back of something the user just changed
    // (renewed, moved, marked sold). Always check with the server instead of
    // reusing the browser's copy; an unchanged answer is still a cheap 304.
    cache: requiresAuth && method === 'GET' ? 'no-cache' : 'default',
    headers: {
      'Content-Type': 'application/json',
      ...csrfHeaders,
      ...headers,
      ...(keyInfo ? { 'X-Response-Key': keyInfo.encryptedKeyBase64 } : {}),
    },
  };

  // Add authorization header if required
  if (requiresAuth) {
    const token = tokenService.getAccessToken();
    if (token) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${token}`,
      };
    }
  }

  // Add body if present
  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${endpoint}`, config);

  // Handle non-JSON responses
  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');

  // Handle 401 Unauthorized - try to refresh token
  if (response.status === 401 && requiresAuth && retryCount === 0) {
    const newAccessToken = await refreshAccessToken();

    if (newAccessToken) {
      return apiRequest<T>(endpoint, options, 1);
    } else {
      tokenService.clearTokens();
      // Emit custom event for session expiration
      window.dispatchEvent(new CustomEvent('session-expired'));
      throw new Error('Session expired. Please login again.');
    }
  }

  if (!response.ok) {
    const rawError: unknown = isJson ? await response.json() : { message: response.statusText };
    let error = rawError as ErrorBody;
    if (keyInfo && isEncryptedPayload(rawError)) {
      try { error = await decryptResponse(rawError, keyInfo.rawKey) as ErrorBody; } catch { /* use raw */ }
    }
    throw httpError(error.message || 'An error occurred', response.status, error);
  }

  const rawData: unknown = isJson ? await response.json() : {};

  // Decrypt response if it came back encrypted
  if (keyInfo && isEncryptedPayload(rawData)) {
    let decrypted: unknown;
    try {
      decrypted = await decryptResponse(rawData, keyInfo.rawKey);
    } catch {
      // Key mismatch (server restarted?) — invalidate and retry once
      invalidatePublicKey();
      if (retryCount === 0) {
        return apiRequest<T>(endpoint, options, 1);
      }
      throw new Error('Failed to decrypt server response');
    }
    checkResponseInDevelopment(method, endpoint, decrypted);
    return decrypted as T;
  }

  checkResponseInDevelopment(method, endpoint, rawData);
  return rawData as T;
};

// Helper for file uploads with automatic token refresh
export const uploadRequest = async <T>(
  endpoint: string,
  formData: FormData,
  retryCount = 0,
  method: 'POST' | 'PUT' = 'POST'
): Promise<T> => {
  let token = tokenService.getAccessToken();
  if (!token) {
    // Try to refresh the token before giving up
    const newToken = await refreshAccessToken();
    if (newToken) {
      token = newToken;
    } else {
      tokenService.clearTokens();
      window.dispatchEvent(new CustomEvent('session-expired'));
      throw new Error('Not authorized. Please login again.');
    }
  }

  // Ensure the CSRF cookie is present before upload mutations
  await ensureCsrfToken();

  // Include CSRF token for upload mutations (double-submit cookie pattern)
  const csrfToken = getCsrfToken();

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    },
    body: formData,
  });

  // Handle 401 Unauthorized - try to refresh token
  if (response.status === 401 && retryCount === 0) {
    const newAccessToken = await refreshAccessToken();

    if (newAccessToken) {
      return uploadRequest<T>(endpoint, formData, 1, method);
    } else {
      tokenService.clearTokens();
      // Emit custom event for session expiration
      window.dispatchEvent(new CustomEvent('session-expired'));
      throw new Error('Session expired. Please login again.');
    }
  }

  if (!response.ok) {
    // Same shape as apiRequest's errors, so callers can read the code, field and status.
    // A proxy may answer a too-large upload with HTML, so a body that isn't JSON is fine.
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const errorData: { message?: string; code?: string } = isJson ? await response.json().catch(() => ({})) : {};
    throw Object.assign(new Error(errorData.message || response.statusText || 'Upload failed'), {
      code: errorData.code || null,
      statusCode: response.status,
      details: errorData,
    });
  }

  return response.json();
};

/**
 * Upload for visitors who may not be signed in (e.g. the contact form's ad
 * image): no access token, but the CSRF cookie is bootstrapped and sent back in
 * the header, or the backend rejects the POST with 403. Errors have the same
 * shape as uploadRequest's.
 */
export const publicUploadRequest = async <T>(endpoint: string, formData: FormData): Promise<T> => {
  await ensureCsrfToken();
  const csrfToken = getCsrfToken();
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    credentials: 'include',
    headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {},
    body: formData,
  });
  if (!response.ok) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const errorData: { message?: string; code?: string } = isJson ? await response.json().catch(() => ({})) : {};
    throw Object.assign(new Error(errorData.message || response.statusText || 'Upload failed'), {
      code: errorData.code || null,
      statusCode: response.status,
      details: errorData,
    });
  }
  return response.json();
};

/** A binary response (e.g. a generated file) plus the headers that describe it. */
export interface BlobResponse {
  blob: Blob;
  headers: Headers;
}

/**
 * Authenticated request that returns a file instead of JSON — used for
 * server-generated downloads that are never stored anywhere. Same auth,
 * CSRF and 401-refresh handling as `apiRequest`; error bodies are JSON.
 */
export const blobRequest = async (
  endpoint: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal } = {},
  retryCount = 0
): Promise<BlobResponse> => {
  const { method = 'POST', body, signal } = options;

  if (MUTATION_METHODS.has(method)) await ensureCsrfToken();
  const token = tokenService.getAccessToken();

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    credentials: 'include',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(MUTATION_METHODS.has(method) ? csrfHeaders() : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 401 && retryCount === 0) {
    const newAccessToken = await refreshAccessToken();
    if (newAccessToken) return blobRequest(endpoint, options, 1);
    tokenService.clearTokens();
    window.dispatchEvent(new CustomEvent('session-expired'));
    throw new Error('Session expired. Please login again.');
  }

  if (!response.ok) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data: ErrorBody = isJson ? await response.json().catch(() => ({})) : {};
    throw httpError(data.message || response.statusText || 'Request failed', response.status, data, false);
  }

  return { blob: await response.blob(), headers: response.headers };
};
