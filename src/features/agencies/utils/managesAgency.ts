type Person = string | { _id?: string; id?: string } | null | undefined;
const idOf = (person: Person): string => (typeof person === 'string' ? person : String(person?._id ?? person?.id ?? ''));

/** An agency's page is answered with its admins as people, other answers only name their ids. */
export const isAdminOf = (admins: readonly Person[] | undefined, userId: string): boolean => !!userId && (admins ?? []).some((admin) => idOf(admin) === userId);
export const withoutAdmin = <P extends Person>(admins: readonly P[] | undefined, userId: string): P[] => (admins ?? []).filter((admin) => idOf(admin) !== userId);

/** Whether this account may change the agency: its owner, or one of its admins. The server decides again. */
export const managesAgency = (agency: { ownerId?: Person; admins?: Person[] }, account?: { id?: string; _id?: string } | null): boolean => {
  const mine = [account?.id, account?._id].filter(Boolean).map(String);
  return [agency.ownerId, ...(agency.admins ?? [])].some((person) => mine.includes(idOf(person)));
};
