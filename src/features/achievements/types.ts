export const ACHIEVEMENT_TYPES = ['award', 'certification', 'milestone', 'recognition', 'membership'] as const;
export type AchievementType = (typeof ACHIEVEMENT_TYPES)[number];

export interface Achievement {
  id: string;
  type: AchievementType;
  title: string;
  description?: string;
  dateReceived: string;
  expiryDate?: string;
  issuingOrganization: string;
  /** A page elsewhere that shows it. */
  documentUrl?: string;
  /** A certificate was uploaded; see `documentAddress`. */
  hasFile?: boolean;
  isVerified: boolean;
}

export interface AchievementInput {
  type: AchievementType;
  title: string;
  description: string;
  /** yyyy-mm-dd */
  dateReceived: string;
  /** yyyy-mm-dd, or empty */
  expiryDate: string;
  issuingOrganization: string;
  /** Only when the link changed; empty takes the document away. */
  documentUrl?: string;
}

/** Whose achievements: an agency's, or an agent's (by their account). */
export interface AchievementOwner { kind: 'agency' | 'user'; id: string }
