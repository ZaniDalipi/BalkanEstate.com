import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { removeAgentFromAgency } from '@/src/features/agencies/api/agencyApi';
import { agencyKeys } from '@/src/features/agencies/api/agencyKeys';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { agencyTeamKeys } from '@/src/shared/query/queryKeys';
import { agencyDashboardKeys } from '../api/agencyDashboardKeys';
import type { DashboardAgent } from '../types';

/** Asks first, takes the agent out, then counts the team again everywhere. */
export function useRemoveAgent(agencyId: string, agencyName?: string) {
  const { t } = useTranslation(['agencyDetails', 'agencyDashboard']);
  const { confirm } = useConfirmation();
  const queryClient = useQueryClient();
  const removal = useMutation({
    mutationFn: (agent: DashboardAgent) => removeAgentFromAgency(agencyId, agent.userId),
    onSuccess: (_, { userId }) => {
      queryClient.setQueryData<DashboardAgent[]>(agencyDashboardKeys.agents(agencyId), (team) => team?.filter((agent) => agent.userId !== userId));
      void queryClient.invalidateQueries({ queryKey: agencyDashboardKeys.all });
      void queryClient.invalidateQueries({ queryKey: agencyKeys.all });
      void queryClient.invalidateQueries({ queryKey: agencyTeamKeys.of(agencyId) });
    },
  });

  const remove = async (agent: DashboardAgent): Promise<void> => {
    const sure = await confirm({
      title: t('confirmations.removeAgentTitle', 'Remove Agent'),
      message: `${t('confirmations.removeAgent', { name: agent.name, agency: agencyName ?? t('agencyDashboard:agents.yourAgency', 'your agency') })}\n\n${t('confirmations.removeAgentDetails')}`,
      confirmLabel: t('confirmations.removeButton', 'Remove'),
      cancelLabel: t('confirmations.cancelButton', 'Cancel'),
      type: 'danger',
    });
    if (sure) removal.mutate(agent);
  };

  return { remove, removingId: removal.isPending ? removal.variables?.userId : undefined, error: removal.error };
}
