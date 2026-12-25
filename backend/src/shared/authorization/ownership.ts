import { allow, deny, denyHidden, type Decision } from './decision';
import type { Actor } from './permissions';

/** An id from an ObjectId, a text, or a populated document. */
export const idOf = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value || null;
  if (typeof value === 'object') {
    const { _id: inner } = value as { _id?: unknown };
    // An ObjectId's own `_id` is itself.
    if (inner !== undefined && inner !== null && inner !== value) return idOf(inner);
    const text = String(value);
    return /^[a-fA-F0-9]{24}$/.test(text) ? text : null;
  }
  return null;
};

/** False when either side is missing: "nobody owns it" never means "you own it". */
export const sameId = (a: unknown, b: unknown): boolean => {
  const left = idOf(a);
  const right = idOf(b);
  return left !== null && right !== null && left.toLowerCase() === right.toLowerCase();
};

export const isOneOf = (id: unknown, ids: readonly unknown[] | null | undefined): boolean => (ids ?? []).some((other) => sameId(id, other));

interface OwnerRule {
  /** Admins may act on it too. Off by default. */
  adminsToo?: boolean;
  /** Private things answer 404 to strangers; public ones (a listing) answer 403. */
  hidden?: boolean;
  reason?: string;
}

export const ownerOnly = (actor: Actor, ownerId: unknown, { adminsToo = false, hidden = false, reason = 'Not allowed' }: OwnerRule = {}): Decision => {
  if (sameId(actor.id, ownerId) || (adminsToo && actor.isAdmin)) return allow;
  return hidden ? denyHidden(reason) : deny(reason);
};

/** `/buildings/:b/units/:u` is valid only when the unit really is in that building. */
export const childOf = (childParentId: unknown, parentId: unknown): Decision =>
  sameId(childParentId, parentId) ? allow : denyHidden('Not part of this parent');
