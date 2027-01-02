/** The word that starts only the server; people never type it. */
export const SERVE = 'serve-only';

/** Whether a changed file (path inside `src`) is part of the running server. */
export const belongsToServer = (file: string): boolean =>
  /\.(ts|json)$/.test(file) && !/(^|[\\/])__tests__[\\/]|\.test\.ts$/.test(file);
