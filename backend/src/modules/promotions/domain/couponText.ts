/** Codes made before 2027 name their account by its id, which says nothing to staff: they see who it is instead. */
export const withoutAccountId = (description?: string): string | undefined => description?.replace(/ for user [0-9a-f]{24}$/i, '');
