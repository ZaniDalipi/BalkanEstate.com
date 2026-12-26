import { apiRequest, uploadRequest } from '@/src/shared/api';
import { API_URL } from '@/src/shared/api/config';
import { externalHref } from '@/src/shared/utils/externalUrl';
import type { Achievement, AchievementInput, AchievementOwner } from '../types';

const encoded = encodeURIComponent;
/** Agents change only their own, so their id is not part of the address. */
const changesAt = ({ kind, id }: AchievementOwner): string => (kind === 'agency' ? `/achievements/agency/${encoded(id)}` : '/achievements/user');

export const getAchievements = async ({ kind, id }: AchievementOwner): Promise<Achievement[]> =>
  (await apiRequest<{ achievements?: Achievement[] }>(`/achievements/${kind}/${encoded(id)}`)).achievements ?? [];

/** Adds one, or changes the one with `id`; the certificate goes along in the same request. */
export const saveAchievement = async (owner: AchievementOwner, input: AchievementInput, { id, file }: { id?: string; file?: File } = {}): Promise<Achievement[]> => {
  const form = new FormData();
  Object.entries(input).forEach(([field, value]) => { if (value !== undefined) form.append(field, value); });
  if (file) form.append('document', file, file.name);
  const address = id ? `${changesAt(owner)}/${encoded(id)}` : changesAt(owner);
  return (await uploadRequest<{ achievements: Achievement[] }>(address, form, 0, id ? 'PUT' : 'POST')).achievements;
};

export const deleteAchievement = async (owner: AchievementOwner, id: string): Promise<Achievement[]> =>
  (await apiRequest<{ achievements: Achievement[] }>(`${changesAt(owner)}/${encoded(id)}`, { method: 'DELETE', requiresAuth: true })).achievements;

/** Where a visitor opens the certificate: the uploaded file, or the page it was linked to. */
export const documentAddress = ({ kind, id }: AchievementOwner, achievement: Pick<Achievement, 'id' | 'hasFile' | 'documentUrl'>): string | undefined =>
  achievement.hasFile ? `${API_URL}/achievements/document/${kind}/${encoded(id)}/${encoded(achievement.id)}` : externalHref(achievement.documentUrl);
