import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { checkSavedAgent, toggleSavedAgent } from '../../../data/agentApi';
import { agentKeys } from '../../../data/agentKeys';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** Whether the user saved this agent, and saving or unsaving it (shown at once, undone if it fails). */
export function useSavedAgent(agentId: string) {
  const { t } = useTranslation(['agents']);
  const { state } = useAppContext();
  const { success, error: showError } = useNotification();
  const check = useQuery({
    queryKey: agentKeys.saved(agentId),
    queryFn: () => checkSavedAgent(agentId),
    enabled: state.isAuthenticated && !!agentId,
    retry: false,
    placeholderData: undefined,
  });
  // What the user chose here wins over the check.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const savedAgent = chosen ?? (check.data?.isSaved ?? false);

  const handleSaveAgent = async () => {
    if (!state.isAuthenticated) {
      dialogActions.openAuth();
      return;
    }
    const previous = savedAgent;
    try {
      setChosen(!previous);
      const response = await toggleSavedAgent(agentId);
      setChosen(response.isSaved);
      await success(
        response.isSaved ? t('profilePage.agentSaved', 'Agent saved!') : t('profilePage.agentUnsaved', 'Agent removed'),
        response.isSaved ? t('profilePage.agentSavedMsg', 'Added to your favorites') : t('profilePage.agentUnsavedMsg', 'Removed from your favorites'),
      );
    } catch (err) {
      setChosen(previous);
      showError(t('profilePage.saveError', 'Failed to save agent'), (err as { message?: string } | null)?.message || t('profilePage.saveErrorMessage', 'Please try again.'));
    }
  };

  return { savedAgent, handleSaveAgent };
}
