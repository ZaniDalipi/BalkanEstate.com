import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SavedSearch } from '@/src/shared/types';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { deleteSavedSearch, updateSavedSearch, updateSavedSearchAlerts } from '../../data/savedApi';
import { useSavedSearchesCache } from './useSavedSearches';

export type AlertFrequency = 'instant' | 'daily' | 'weekly';

/** Delete (after a confirmation), rename and the e-mail alert settings of one saved search. */
export function useSavedSearchActions(search: SavedSearch) {
  const { t } = useTranslation(['saved']);
  const cache = useSavedSearchesCache();
  const { confirm } = useConfirmation();
  const { error, warning, success } = useNotification();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(search.name);
  const [isUpdating, setIsUpdating] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(search.alertsEnabled || false);
  const [alertFrequency, setAlertFrequency] = useState<AlertFrequency>(search.alertFrequency || 'instant');
  const [isUpdatingAlerts, setIsUpdatingAlerts] = useState(false);

  const remove = async () => {
    const confirmed = await confirm({
      title: t('accordion.deleteTitle', 'Delete Saved Search'),
      message: t('accordion.confirmDelete', { name: search.name }),
      confirmLabel: t('accordion.deleteButton', 'Delete'),
      cancelLabel: t('accordion.cancelButton', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      await deleteSavedSearch(search.id);
      cache.remove(search.id);
    } catch {
      await error(t('accordion.errorTitle', 'Error'), t('accordion.deleteFailed'));
    } finally {
      setIsDeleting(false);
    }
  };

  const startRename = () => { setIsRenaming(true); setNewName(search.name); };
  const cancelRename = () => { setIsRenaming(false); setNewName(search.name); };
  const saveRename = async () => {
    if (!newName.trim()) {
      await warning(t('accordion.warningTitle', 'Warning'), t('accordion.enterName'));
      return;
    }
    setIsUpdating(true);
    try {
      await updateSavedSearch(search.id, newName);
      cache.replace({ ...search, name: newName });
      setIsRenaming(false);
    } catch {
      await error(t('accordion.errorTitle', 'Error'), t('accordion.renameFailed'));
    } finally {
      setIsUpdating(false);
    }
  };

  /** Saves the alert settings; resolves once done (the menu then closes). */
  const updateAlerts = async (enabled: boolean, frequency: AlertFrequency) => {
    setIsUpdatingAlerts(true);
    try {
      await updateSavedSearchAlerts(search.id, enabled, frequency);
      setAlertsEnabled(enabled);
      setAlertFrequency(frequency);
      cache.replace({ ...search, alertsEnabled: enabled, alertFrequency: frequency });
      if (enabled) {
        await success(t('accordion.alertsEnabled', 'Alerts enabled'), t('accordion.alertsEnabledDesc', 'You will receive {{frequency}} notifications', { frequency }));
      }
    } catch {
      await error(t('accordion.errorTitle', 'Error'), t('accordion.alertUpdateFailed', 'Failed to update alert settings'));
    } finally {
      setIsUpdatingAlerts(false);
    }
  };

  return {
    isDeleting, remove,
    rename: { isRenaming, newName, setNewName, isUpdating, start: startRename, cancel: cancelRename, save: saveRename },
    alerts: { enabled: alertsEnabled, frequency: alertFrequency, isUpdating: isUpdatingAlerts, update: updateAlerts },
  };
}
