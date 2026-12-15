/**
 * What a photo shown in the viewer belongs to. External (feed) photos aren't
 * stored by us, so the server only restyles one after checking it belongs to
 * this listing, development, or the signed-in user's import draft.
 */
export type PhotoOwner =
  | { kind: 'property'; id: string }
  | { kind: 'development'; id: string }
  | { kind: 'draft'; id: string };

/** The owner as the restyle request's body fields. */
export const photoOwnerBody = (owner: PhotoOwner | undefined): Record<string, string> => {
  if (!owner) return {};
  if (owner.kind === 'development') return { developmentId: owner.id };
  if (owner.kind === 'draft') return { draftId: owner.id };
  return { propertyId: owner.id };
};
