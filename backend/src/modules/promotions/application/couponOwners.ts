import Agency from '../../../models/Agency';
import User from '../../../models/User';

/** Who a code was made for. `gone`: the account was deleted. */
export type CouponOwner = { kind: 'agency'; name: string; person: string } | { kind: 'agent' | 'user'; name: string; email: string } | { kind: 'gone' };

/** Looks the accounts up together. Codes of an agency's owner are shared by the agency, so it is named. */
export const couponOwners = async (ids: readonly unknown[]): Promise<(id: unknown) => CouponOwner | null> => {
  const wanted = [...new Set(ids.filter(Boolean).map(String))];
  const [users, agencies] = await Promise.all([
    User.find({ _id: { $in: wanted } }).select('name email role').lean(), Agency.find({ ownerId: { $in: wanted } }).select('name ownerId').lean(),
  ]);
  const people = new Map(users.map((user) => [String(user._id), user]));
  const agencyOf = new Map(agencies.map(({ ownerId, name }) => [String(ownerId), name]));
  return (id) => {
    if (!id) return null;
    const user = people.get(String(id));
    if (!user) return { kind: 'gone' };
    const name = user.name || user.email;
    const agency = agencyOf.get(String(id));
    return agency ? { kind: 'agency', name: agency, person: name } : { kind: user.role === 'agent' ? 'agent' : 'user', name, email: user.email };
  };
};
