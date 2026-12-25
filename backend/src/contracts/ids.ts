/**
 * The id formats the API sends and accepts. Every response carries a record's
 * public id (`id`): its 12-byte ObjectId, obfuscated and written as 16 base64url
 * characters. Most endpoints still accept the raw 24-character hex ObjectId.
 * The encoding itself is the backend's (`shared/utils/idObfuscation.ts`).
 * See README.md.
 *
 * Neither pattern has the `g` flag, so `test()` keeps no state between calls.
 */

/** A raw MongoDB ObjectId: 24 hex characters, either case. */
export const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

/** A public (encoded) id: 16 base64url characters. */
export const PUBLIC_ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;
