import type { Development } from '../types';
import { telHref } from './builderLinks';

type PhoneSource = Pick<Development, 'contact' | 'builder'>;
type Owned = Pick<Development, 'ownerId' | 'agencyId'>;
interface Viewer {
  id?: string;
  _id?: string;
  agencyId?: string;
}

/**
 * The number buyers call about a residence: its own sales contact, else the
 * public number of its builder (or of the agency standing in for one). Only a
 * number that makes a working `tel:` link counts; undefined when there is none.
 */
export function salesPhone(development: PhoneSource | null | undefined): string | undefined {
  if (!development) return undefined;
  return [development.contact?.phone, development.builder?.phone].map((p) => p?.trim()).find((p) => !!telHref(p));
}

/** Whether the signed-in user is the residence's owner (in person or through its agency): they can add a number. */
export function ownsResidence(development: Owned | null | undefined, viewer: Viewer | null | undefined): boolean {
  if (!development || !viewer) return false;
  const ids = [viewer.id, viewer._id].filter(Boolean);
  if (ids.includes(development.ownerId)) return true;
  return !!viewer.agencyId && (viewer.agencyId === development.agencyId || viewer.agencyId === development.ownerId);
}
