import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { agencyKeys } from '@/src/features/agencies/api/agencyKeys';
import { agencyTeamKeys } from '@/src/shared/query/queryKeys';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { giveCode } from '../../data/teamApi';
import { giveCodeErrorFrom, type TeamMember } from '../../domain/team';

/** Asks first, then gives the agent one of the agency's codes. One at a time, so a second press does nothing. */
export function useGiveCode(agencyId: string) {
  const { t } = useTranslation(['myPlan', 'common']);
  const { confirm } = useConfirmation();
  const queryClient = useQueryClient();
  const { mutate, isPending, variables, error, isSuccess } = useMutation({
    mutationFn: ({ userId }: TeamMember) => giveCode(agencyId, userId),
    onSuccess: (team) => {
      queryClient.setQueryData(agencyTeamKeys.of(agencyId), team);
      void queryClient.invalidateQueries({ queryKey: agencyKeys.all });
    },
    // Somebody else may have changed the team meanwhile
    onError: () => { void queryClient.invalidateQueries({ queryKey: agencyTeamKeys.of(agencyId) }); },
  });

  const give = async (member: TeamMember): Promise<void> => {
    if (isPending) return;
    const sure = await confirm({
      title: t('myPlan:team.giveCode', 'Give code'),
      message: t('myPlan:team.giveCodeQuestion', { defaultValue: '{{name}} gets an agent plan until the plan of your agency ends. It uses one of your seats.', name: member.name }),
      confirmLabel: t('myPlan:team.giveCode', 'Give code'), cancelLabel: t('common:cancel', 'Cancel'), type: 'info',
    });
    if (sure) mutate(member);
  };

  return { give, givingTo: isPending ? variables?.userId : undefined, error: error ? giveCodeErrorFrom(error) : null, given: isSuccess ? variables?.name : undefined };
}
