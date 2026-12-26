type Person = string | { _id?: string; id?: string } | null | undefined;
const idOf = (person: Person): string => (typeof person === 'string' ? person : String(person?._id ?? person?.id ?? ''));

/** Whether this account may change the agency: its owner, or one of its admins. The server decides again. */
export const managesAgency = (agency: { ownerId?: Person; admins?: Person[] }, account?: { id?: string; _id?: string } | null): boolean => {
  const mine = [account?.id, account?._id].filter(Boolean).map(String);
  return [agency.ownerId, ...(agency.admins ?? [])].some((person) => mine.includes(idOf(person)));
};
