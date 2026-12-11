/** HTTP status carried by an error thrown from `apiRequest`, if any. */
export function errorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const status = (error as { statusCode?: unknown }).statusCode;
  return typeof status === 'number' ? status : undefined;
}

/** True when the server answered 404: the thing asked for does not exist. */
export function isNotFoundError(error: unknown): boolean {
  return errorStatus(error) === 404;
}
