/** Awards, certifications and memberships an agent or agency shows on its profile. */

export interface Achievement {
  id: string;
  type: 'award' | 'certification' | 'milestone' | 'recognition' | 'membership';
  title: string;
  description?: string;
  dateReceived: Date | string;
  expiryDate?: Date | string;
  issuingOrganization: string;
  documentUrl?: string;
  documentPublicId?: string;
  isVerified: boolean;
  verifiedAt?: Date | string;
  createdAt: Date | string;
  updatedAt?: Date | string;
}

export interface AchievementInput {
  type: Achievement['type'];
  title: string;
  description?: string;
  dateReceived: Date | string;
  expiryDate?: Date | string;
  issuingOrganization: string;
  documentUrl?: string;
}

/**
 * A visitor who may not see a profile's achievements (403), or a profile without
 * any (404), gets an empty list: achievements are optional on a profile.
 */
export const isMissingAchievements = (statusCode: number | undefined): boolean =>
  statusCode === 404 || statusCode === 403;
