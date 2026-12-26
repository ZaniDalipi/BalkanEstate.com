import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { achievementKeys } from '@/src/shared/query/queryKeys';
import { deleteAchievement, getAchievements, saveAchievement } from '../api/achievementApi';
import type { Achievement, AchievementInput, AchievementOwner } from '../types';

/** The achievements of an agency or an agent, and changing them. Every place that shows them follows at once. */
export function useAchievements(owner: AchievementOwner) {
  const client = useQueryClient();
  const queryKey = achievementKeys.of(owner.kind, owner.id);
  const query = useQuery({ queryKey, queryFn: () => getAchievements(owner), enabled: !!owner.id, staleTime: 60_000 });
  const onSuccess = (achievements: Achievement[]) => client.setQueryData(queryKey, achievements);
  const save = useMutation({
    mutationFn: ({ input, id, file }: { input: AchievementInput; id?: string; file?: File }) => saveAchievement(owner, input, { id, file }),
    onSuccess,
  });
  const remove = useMutation({ mutationFn: (id: string) => deleteAchievement(owner, id), onSuccess });
  return { achievements: query.data ?? [], isLoading: query.isPending && !!owner.id, isError: query.isError, retry: () => void query.refetch(), save, remove };
}
