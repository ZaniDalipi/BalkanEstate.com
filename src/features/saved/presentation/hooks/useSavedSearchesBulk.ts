import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SavedSearch } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { deleteAllSavedSearches, updateSavedSearchAlerts } from '../../data/savedApi';
import { useSavedSearchesCache } from './useSavedSearches';

/**
 * The page-wide actions on saved searches: e-mail alerts on/off for all of
 * them (Pro only, otherwise to pricing) and delete all after a confirmation.
 */
export function useSavedSearchesBulk(savedSearches: SavedSearch[], isPro: boolean) {
  const { t } = useTranslation(['saved']);
  const { dispatch } = useAppContext();
  const cache = useSavedSearchesCache();
  const { confirm } = useConfirmation();
  const { success, error: showError } = useNotification();
  const [isClearing, setIsClearing] = useState(false);
  const [isTogglingAlerts, setIsTogglingAlerts] = useState(false);
  const emailAlertsEnabled = savedSearches.some(search => search.alertsEnabled);

  const toggleEmailAlerts = async () => {
    if (!isPro) {
      navigate(paths.pricing());
      return;
    }
    if (savedSearches.length === 0) {
      await showError(
        t('alerts.noSearchesTitle', 'No Saved Searches'),
        t('alerts.noSearchesMessage', 'Save a property search first, then enable email alerts to get notified about new matches')
      );
      return;
    }
    const enable = !emailAlertsEnabled;
    setIsTogglingAlerts(true);
    try {
      await Promise.all(savedSearches.map(search =>
        updateSavedSearchAlerts(search.id, enable, search.alertFrequency || 'instant')));
      savedSearches.forEach(search => cache.replace({ ...search, alertsEnabled: enable }));
      if (enable) {
        await success(
          t('alerts.enabledTitle', 'Alerts Enabled'),
          t('alerts.enabledMessage', 'You will receive email notifications for all saved searches')
        );
      } else {
        await success(
          t('alerts.disabledTitle', 'Alerts Disabled'),
          t('alerts.disabledMessage', 'Email notifications have been turned off')
        );
      }
    } catch {
      await showError(t('common:error', 'Error'), t('alerts.toggleFailed', 'Failed to update alert settings'));
    } finally {
      setIsTogglingAlerts(false);
    }
  };

  const clearAll = async () => {
    const confirmed = await confirm({
      title: t('clearAll.confirmTitle', 'Delete All Saved Searches'),
      message: t('clearAll.confirmMessage', 'Are you sure you want to delete all saved searches? This cannot be undone.'),
      confirmLabel: t('clearAll.confirmButton', 'Delete All'),
      cancelLabel: t('clearAll.cancelButton', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;
    setIsClearing(true);
    try {
      await deleteAllSavedSearches();
      cache.clear();
    } catch {
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'error',
          title: t('common:error', 'Error'),
          message: t('saved:searches.clearFailed', 'Failed to clear saved searches'),
        },
      });
    } finally {
      setIsClearing(false);
    }
  };

  return { emailAlertsEnabled, toggleEmailAlerts, isTogglingAlerts, clearAll, isClearing };
}
