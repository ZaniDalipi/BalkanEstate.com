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
