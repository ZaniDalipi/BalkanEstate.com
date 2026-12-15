import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addAgencyAchievement, deleteAgencyAchievement, getAgencyAchievements, updateAgencyAchievement,
} from '@/src/features/achievements';
import type { Achievement } from '@/components/shared/AchievementsSection';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { agencyKeys } from '../../../data/agencyKeys';
import type { AgencyDetail } from '../../../domain/agencyTypes';
import { useAgencyT } from './useAgencyT';

type AchievementInput = Omit<Achievement, 'id' | 'createdAt' | 'isVerified'>;

const inputOf = (a: Partial<Achievement>) => ({
  type: a.type, title: a.title, description: a.description, dateReceived: a.dateReceived,
  expiryDate: a.expiryDate, issuingOrganization: a.issuingOrganization, documentUrl: a.documentUrl,
});

/**
 * The agency's awards and certifications, and adding, editing and deleting them.
 * The list is the achievements endpoint's (the agency's own copy until it answers).
 * Changes are sent with the agency's public `id`, which the backend decodes.
 */
export const useAgencyAchievements = (agency: AgencyDetail) => {
  const t = useAgencyT();
  const { success, error } = useNotification();
  const queryClient = useQueryClient();
  const readId = agency._id || agency.id || '';
  const writeId = agency.id || '';
  const key = agencyKeys.achievements(readId);
  const query = useQuery({
    queryKey: key,
    queryFn: () => getAgencyAchievements(readId),
    enabled: !!readId,
    retry: false,
  });
  const embedded = agency.achievements as Achievement[] | undefined;
  const achievements = useMemo<Achievement[]>(() => query.data ?? embedded ?? [], [query.data, embedded]);

  const update = useCallback((change: (list: Achievement[]) => Achievement[]) => {
    queryClient.setQueryData<Achievement[]>(agencyKeys.achievements(readId), old => change(old ?? achievements));
  }, [queryClient, readId, achievements]);

  const run = useCallback(async (action: () => Promise<void>, done: [string, string, string, string], failed: [string, string]) => {
    if (!writeId) return;
    try {
      await action();
      await success(t(done[0], done[1]), t(done[2], done[3]));
    } catch (err) {
      await error(t('messages.errorTitle', 'Error'), err instanceof Error ? err.message : t(failed[0], failed[1]));
      throw err;
    }
  }, [writeId, success, error, t]);

  const add = (achievement: AchievementInput) => run(async () => {
    const created = await addAgencyAchievement(writeId, inputOf(achievement) as Parameters<typeof addAgencyAchievement>[1]);
    update(list => [...list, created as Achievement]);
  }, ['achievements.addedTitle', 'Achievement Added', 'achievements.addedMessage', 'The achievement has been added successfully'],
  ['achievements.addFailed', 'Failed to add achievement']);

  const edit = (id: string, achievement: Partial<Achievement>) => run(async () => {
    const updated = await updateAgencyAchievement(writeId, id, inputOf(achievement));
    update(list => list.map(a => (a.id === id ? updated as Achievement : a)));
  }, ['achievements.updatedTitle', 'Achievement Updated', 'achievements.updatedMessage', 'The achievement has been updated successfully'],
  ['achievements.updateFailed', 'Failed to update achievement']);

  const remove = (id: string) => run(async () => {
    await deleteAgencyAchievement(writeId, id);
    update(list => list.filter(a => a.id !== id));
  }, ['achievements.deletedTitle', 'Achievement Deleted', 'achievements.deletedMessage', 'The achievement has been deleted'],
  ['achievements.deleteFailed', 'Failed to delete achievement']);

  return { achievements, add, edit, remove };
};
