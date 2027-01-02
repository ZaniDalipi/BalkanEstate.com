import { UserRole, type User } from '@/types';

/** The two ways a buyer can become somebody who posts. */
export type SellerRole = UserRole.PRIVATE_SELLER | UserRole.AGENT;

/**
 * What the server still needs for the role: an agent's details are asked once,
 * and everybody who posts has a phone number.
 */
export const missingFor = (role: SellerRole, { phone, licenseNumber }: Pick<User, 'phone' | 'licenseNumber'>): 'nothing' | 'phone' | 'agent-details' => {
  if (role === UserRole.AGENT) return licenseNumber && phone ? 'nothing' : 'agent-details';
  return phone ? 'nothing' : 'phone';
};
