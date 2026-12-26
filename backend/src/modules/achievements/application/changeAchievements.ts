import { randomBytes } from 'crypto';
import { deleteImages } from '../../../services/mediaService';
import { uploadDocument } from '../../../services/media/documentUpload';
import { readAchievement, type AchievementRecord } from '../domain/achievement';
import { dropAchievement, findAchievement, insertAchievement, replaceAchievement, type AchievementOwner } from './achievementStore';

export interface AchievementForm {
  body: unknown;
  /** The certificate, a photo or a PDF, already checked by `acceptFile`. */
  file?: Buffer;
  /** Who fills in the form. */
  byUserId: string;
}

/** Stores the certificate, then does the rest; if that fails, the file does not stay behind. */
const withStoredFile = async <T>(owner: AchievementOwner, { file, byUserId }: AchievementForm, rest: (publicId?: string) => Promise<T>): Promise<T> => {
  if (!file) return rest();
  const { publicId } = await uploadDocument(file, { userId: byUserId, type: 'achievement', ...(owner.kind === 'agency' ? { agencyId: owner.id } : {}) });
  try {
    return await rest(publicId);
  } catch (error) {
    await deleteImages([publicId]);
    throw error;
  }
};

export const addAchievement = async (owner: AchievementOwner, form: AchievementForm): Promise<AchievementRecord> => {
  const details = readAchievement(form.body);
  return withStoredFile(owner, form, async (publicId) => {
    const record: AchievementRecord = {
      ...details,
      ...(publicId ? { documentPublicId: publicId, documentUrl: undefined } : {}),
      id: `ach_${randomBytes(8).toString('hex')}`,
      isVerified: false,
      createdAt: new Date(),
    };
    await insertAchievement(owner, record);
    return record;
  });
};

/** A file or a link takes the place of what was there; an empty `documentUrl` takes it away. */
const documentAfter = (current: AchievementRecord, body: unknown, link?: string, publicId?: string): Pick<AchievementRecord, 'documentUrl' | 'documentPublicId'> => {
  if (publicId) return { documentPublicId: publicId, documentUrl: undefined };
  const wasSent = (body as { documentUrl?: unknown } | undefined)?.documentUrl !== undefined;
  return { documentUrl: link, documentPublicId: wasSent ? undefined : current.documentPublicId };
};

export const changeAchievement = async (owner: AchievementOwner, id: string, form: AchievementForm): Promise<AchievementRecord> => {
  const current = await findAchievement(owner, id);
  const details = readAchievement(form.body, current);
  const record = await withStoredFile(owner, form, async (publicId) => {
    const changed: AchievementRecord = {
      ...current,
      ...details,
      description: details.description,
      expiryDate: details.expiryDate,
      ...documentAfter(current, form.body, details.documentUrl, publicId),
      // What our staff checked was the earlier version
      isVerified: false,
      verifiedAt: undefined,
      verifiedBy: undefined,
      updatedAt: new Date(),
    };
    await replaceAchievement(owner, changed);
    return changed;
  });
  if (current.documentPublicId && current.documentPublicId !== record.documentPublicId) await deleteImages([current.documentPublicId]);
  return record;
};

export const removeAchievement = async (owner: AchievementOwner, id: string): Promise<void> => {
  const current = await findAchievement(owner, id);
  await dropAchievement(owner, current);
  if (current.documentPublicId) await deleteImages([current.documentPublicId]);
};

export const verifyAchievement = async (owner: AchievementOwner, id: string, byUserId: unknown): Promise<AchievementRecord> => {
  const now = new Date();
  const record = { ...(await findAchievement(owner, id)), isVerified: true, verifiedAt: now, verifiedBy: byUserId, updatedAt: now };
  await replaceAchievement(owner, record);
  return record;
};
