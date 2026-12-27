import { peekIntent } from '@/src/shared/auth/authReturn';

/** The request already being answered, so two photo lists on one page never open two viewers. */
let claimed: string | null = null;

/**
 * Index in `photos` of the photo the user signed in for, or null. Each request
 * is given out once; it stays pending, for the viewer that opens to go on with.
 */
export function claimPhotoIntent(photos: string[]): number | null {
  const intent = peekIntent();
  if (!intent) {
    claimed = null;
    return null;
  }
  if (intent.kind !== 'reimagine-photo' && intent.kind !== 'send-drawing') return null;
  const index = photos.indexOf(intent.key);
  if (index < 0 || claimed === intent.key) return null;
  claimed = intent.key;
  return index;
}
