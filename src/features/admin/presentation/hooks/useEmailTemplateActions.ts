import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import {
  useToggleEmailStatus,
  useResetEmailConfig,
  useResetAllEmailConfigs,
  useSyncMissingEmailConfigs,
  type EmailConfig,
} from './useEmailConfigData';
import { messageOf } from '../../domain/errorMessage';
import { syncResultMessage, toggleConfirmation } from '../../domain/emailTemplates';
import { useEmailNotify } from './useEmailNotify';

/** Switching a template on or off, resetting one or all, and syncing the shipped ones, each confirmed and reported. */
export function useEmailTemplateActions() {
  const showNotification = useEmailNotify();
  const { confirm } = useConfirmation();
  const toggleMutation = useToggleEmailStatus();
  const resetMutation = useResetEmailConfig();
  const resetAllMutation = useResetAllEmailConfigs();
  const syncMissingMutation = useSyncMissingEmailConfigs();

  const handleToggleStatus = async (email: EmailConfig) => {
    const { action, options } = toggleConfirmation(email);
    const confirmed = await confirm(options);

    if (!confirmed) return;

    try {
      await toggleMutation.mutateAsync(email.key);
      showNotification({
        title: 'Success',
        type: 'success',
        message: `Email ${action}d successfully`,
      });
    } catch (err) {
      showNotification({
        title: 'Error',
        type: 'error',
        message: messageOf(err) || `Failed to ${action} email`,
      });
    }
  };

  const handleReset = async (email: EmailConfig) => {
    const confirmed = await confirm({
      title: 'Reset to Default',
      message: `Are you sure you want to reset "${email.name}" to its default configuration? This will overwrite any customizations you've made.`,
      confirmLabel: 'Reset',
      type: 'danger',
    });

    if (!confirmed) return;

    try {
      await resetMutation.mutateAsync(email.key);
      showNotification({
        type: 'success',
        message: 'Email reset to default successfully',
      });
    } catch (err) {
      showNotification({
        type: 'error',
        message: messageOf(err) || 'Failed to reset email',
      });
    }
  };

  const handleResetAll = async () => {
    const confirmed = await confirm({
      title: 'Reset All Emails',
      message:
        'Are you sure you want to reset ALL email configurations to their defaults? This will overwrite any customizations you\'ve made to any emails.',
      confirmLabel: 'Reset All',
      type: 'danger',
    });

    if (!confirmed) return;

    try {
      await resetAllMutation.mutateAsync();
      showNotification({
        type: 'success',
        message: 'All emails reset to defaults successfully',
      });
    } catch (err) {
      showNotification({
        type: 'error',
        message: messageOf(err) || 'Failed to reset emails',
      });
    }
  };

  const handleSyncMissing = async () => {
    try {
      const result = await syncMissingMutation.mutateAsync();
      showNotification({
        type: 'success',
        message: syncResultMessage(result),
      });
    } catch (err) {
      showNotification({
        type: 'error',
        message: messageOf(err) || 'Failed to sync email templates',
      });
    }
  };

  return {
    toggleMutation, resetMutation, resetAllMutation, syncMissingMutation,
    handleToggleStatus, handleReset, handleResetAll, handleSyncMissing,
  };
}
