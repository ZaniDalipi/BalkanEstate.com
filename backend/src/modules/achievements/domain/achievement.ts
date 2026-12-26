import { AppError } from '../../../shared/http';
import { date, isWebAddress, oneOf, optional, readFields, text } from '../../../shared/validation';
import { encodeId } from '../../../utils/idObfuscation';

export const ACHIEVEMENT_TYPES = ['award', 'certification', 'milestone', 'recognition', 'membership'] as const;

/** One award or certificate as it is stored in an agency or an agent's account. */
export interface AchievementRecord {
  _id?: unknown;
  id: string;
  type: (typeof ACHIEVEMENT_TYPES)[number];
  title: string;
  description?: string;
  dateReceived: Date;
  expiryDate?: Date;
  issuingOrganization: string;
  /** A page elsewhere that shows it. */
  documentUrl?: string;
  /** The certificate that was uploaded. */
  documentPublicId?: string;
  isVerified: boolean;
  verifiedAt?: Date;
  verifiedBy?: unknown;
  createdAt: Date;
  updatedAt?: Date;
}

export type AchievementDetails = Pick<AchievementRecord, 'type' | 'title' | 'description' | 'dateReceived' | 'expiryDate' | 'issuingOrganization' | 'documentUrl'>;
const DETAILS = ['type', 'title', 'description', 'dateReceived', 'expiryDate', 'issuingOrganization', 'documentUrl'] as const;

const DAY = 24 * 60 * 60 * 1000;

/**
 * What the form says. For a change, whatever was not sent stays as it is
 * (`current`), and an empty text clears a field that may be empty.
 */
export const readAchievement = (body: unknown, current?: AchievementRecord): AchievementDetails => {
  const sent = { ...(body as Record<string, unknown> | undefined) };
  const merged = Object.fromEntries(DETAILS.map((field) => [field, sent[field] !== undefined ? sent[field] : current?.[field]]));
  const details = readFields(merged, {
    type: oneOf(ACHIEVEMENT_TYPES),
    title: text({ min: 3, max: 120 }),
    issuingOrganization: text({ min: 2, max: 160 }),
    description: optional(text({ max: 1000 })),
    // A day ahead: it is tomorrow somewhere already
    dateReceived: date({ max: new Date(Date.now() + DAY) }),
    expiryDate: optional(date()),
    documentUrl: optional(text({ max: 2000 })),
  });
  if (details.expiryDate && details.expiryDate <= details.dateReceived) throw AppError.badRequest('EXPIRES_TOO_EARLY', 'The expiry date must be after the date received', 'expiryDate');
  if (!isWebAddress(details.documentUrl)) throw AppError.badRequest('INVALID_LINK', 'The link must be a web address', 'documentUrl');
  return details;
};

/** Older answers named an achievement by its database id, plain or encoded. */
export const isNamed = (record: AchievementRecord, id: string): boolean =>
  record.id === id || (!!record._id && [String(record._id), encodeId(String(record._id))].includes(id));

/** What everybody may see. Where the uploaded file lies stays here: `hasFile` says that there is one to open. */
export const shownAchievement = (record: AchievementRecord) => ({
  id: record.id,
  type: record.type,
  title: record.title,
  description: record.description,
  dateReceived: record.dateReceived,
  expiryDate: record.expiryDate,
  issuingOrganization: record.issuingOrganization,
  documentUrl: record.documentUrl,
  hasFile: !!record.documentPublicId,
  isVerified: !!record.isVerified,
  verifiedAt: record.verifiedAt,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});
export type ShownAchievement = ReturnType<typeof shownAchievement>;
export const shownAchievements = (records: readonly AchievementRecord[] | null | undefined): ShownAchievement[] => (records ?? []).map(shownAchievement);
