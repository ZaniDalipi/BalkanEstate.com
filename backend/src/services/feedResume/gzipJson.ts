import { gunzipSync, gzipSync } from 'zlib';

/** Text ↔ gzip, for the pages and listings a feed fetch keeps between runs. */
export const gzipText = (text: string): Buffer => gzipSync(Buffer.from(text, 'utf8'));

/**
 * Text from a stored gzip field. Mongoose documents hold a Buffer, lean reads
 * a BSON Binary (bytes in `.buffer`).
 */
export const gunzipText = (stored: unknown): string => {
  const bytes = Buffer.isBuffer(stored)
    ? stored
    : stored instanceof Uint8Array
      ? Buffer.from(stored)
      : Buffer.from((stored as { buffer: Uint8Array }).buffer);
  return gunzipSync(bytes).toString('utf8');
};
