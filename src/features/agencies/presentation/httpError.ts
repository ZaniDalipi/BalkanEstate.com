/** The fields the shared httpClient puts on the errors it throws. */
interface HttpErrorFields {
  statusCode?: number;
  code?: string | null;
  details?: { message?: string; error?: string };
}

const fields = (err: unknown): HttpErrorFields =>
  (err && typeof err === 'object' ? err : {}) as HttpErrorFields;

/** The HTTP status of a failed request (undefined for network errors). */
export const httpStatus = (err: unknown): number | undefined => fields(err).statusCode;

/** The API's error code (`code` in the error body). */
export const httpErrorCode = (err: unknown): string | null | undefined => fields(err).code;

/**
 * The message the server sent with its error (`message`, or `error` for the
 * endpoints that use that field), or `fallback` when it sent none.
 */
export const serverMessage = (err: unknown, fallback: string): string => {
  const details = fields(err).details;
  return details?.message || details?.error || fallback;
};

/** The `error` field of the server's error body (endpoints that put their reason there), or `fallback`. */
export const serverErrorField = (err: unknown, fallback: string): string => fields(err).details?.error || fallback;

/** The message of a thrown error, or `fallback`. */
export const errorText = (err: unknown, fallback: string): string =>
  (err instanceof Error && err.message) || fallback;
