import type { IUser } from '../../../models/User';

/** The account as the sign-in answers show it to its owner. */
export const accountSummary = (user: IUser) => ({
  id: String(user._id),
  email: user.email,
  name: user.name,
  phone: user.phone,
  role: user.role,
  avatarUrl: user.avatarUrl,
  city: user.city,
  country: user.country,
  agencyName: user.agencyName,
  agentId: user.agentId,
  licenseNumber: user.licenseNumber,
  isSubscribed: user.isSubscribed,
});
