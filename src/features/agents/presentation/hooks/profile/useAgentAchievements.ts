import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Achievement } from '@/components/shared/AchievementsSection';
import { addUserAchievement, deleteUserAchievement, getUserAchievements, updateUserAchievement } from '@/src/features/achievements';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { agentKeys } from '../../../data/agentKeys';

type AchievementFields = Pick<Achievement, 'type' | 'title' | 'description' | 'dateReceived' | 'expiryDate' | 'issuingOrganization' | 'documentUrl'>;

const fieldsOf = (a: Partial<Achievement>): AchievementFields => ({
  type: a.type, title: a.title, description: a.description, dateReceived: a.dateReceived,
  expiryDate: a.expiryDate, issuingOrganization: a.issuingOrganization, documentUrl: a.documentUrl,
} as AchievementFields);

/** The agent's awards, and adding, changing or removing one (each says how it went). */
export function useAgentAchievements(userId: string) {
  const { t } = useTranslation(['agents']);
  const queryClient = useQueryClient();
  const { success, error: showError } = useNotification();
  const key = agentKeys.achievements(userId);
  const achievements = useQuery({
    queryKey: key,
    queryFn: () => getUserAchievements(userId) as Promise<Achievement[]>,
    enabled: !!userId,
    placeholderData: undefined,
  });
  const update = (change: (list: Achievement[]) => Achievement[]) =>
    queryClient.setQueryData<Achievement[]>(key, prev => change(prev ?? []));

  const report = async (run: () => Promise<void>, failed: string) => {
    try {
      await run();
    } catch (err) {
      await showError(t('common:error', 'Error'), err instanceof Error ? err.message : failed);
      throw err;
    }
  };

  const handleAddAchievement = (achievement: Omit<Achievement, 'id' | 'createdAt' | 'isVerified'>) => report(async () => {
    const added = await addUserAchievement(fieldsOf(achievement)) as Achievement;
    update(list => [...list, added]);
    await success(t('achievements.addedTitle', 'Achievement Added'), t('achievements.addedMessage', 'The achievement has been added successfully'));
  }, t('achievements.addFailed', 'Failed to add achievement'));

  const handleEditAchievement = (id: string, achievement: Partial<Achievement>) => report(async () => {
    const updated = await updateUserAchievement(id, fieldsOf(achievement)) as Achievement;
    update(list => list.map(a => (a.id === id ? updated : a)));
    await success(t('achievements.updatedTitle', 'Achievement Updated'), t('achievements.updatedMessage', 'The achievement has been updated successfully'));
  }, t('achievements.updateFailed', 'Failed to update achievement'));

  const handleDeleteAchievement = (id: string) => report(async () => {
    await deleteUserAchievement(id);
    update(list => list.filter(a => a.id !== id));
    await success(t('achievements.deletedTitle', 'Achievement Deleted'), t('achievements.deletedMessage', 'The achievement has been deleted'));
  }, t('achievements.deleteFailed', 'Failed to delete achievement'));

  return { agentAchievements: achievements.data ?? [], handleAddAchievement, handleEditAchievement, handleDeleteAchievement };
}
