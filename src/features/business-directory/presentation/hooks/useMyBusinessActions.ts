import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { generateBusinessSlug } from '@/src/shared/utils/slug';
import { useDeleteBusinessListing } from './index';

/**
 * What the user can do with their own listings: open one, edit it inline
 * (`editing`), delete it after confirming, or start a new one.
 * `refetch` reloads the list after an edit is saved.
 */
export function useMyBusinessActions(refetch: () => unknown) {
  const { t } = useTranslation(['businessDirectory', 'account']);
  const { deleteListing } = useDeleteBusinessListing();
  const { confirm } = useConfirmation();
  const { success, error: notifyError } = useNotification();
  const [editing, setEditing] = useState<BusinessListing | null>(null);

  const view = useCallback((listing: BusinessListing) => {
    navigate(paths.businessListing(generateBusinessSlug(listing)));
  }, []);

  const stopEditing = useCallback(() => setEditing(null), []);

  const editSaved = useCallback(() => {
    setEditing(null);
    refetch();
    success(
      t('businessDirectory:myBusinesses.editSuccessTitle', 'Updated'),
      t('businessDirectory:myBusinesses.editSuccessMessage', 'Business listing has been updated.'),
    );
  }, [refetch, success, t]);

  const remove = useCallback(async (listing: BusinessListing) => {
    const confirmed = await confirm({
      title: t('businessDirectory:delete.confirmTitle', 'Delete Listing'),
      message: t('businessDirectory:delete.confirmMessage', { name: listing.name, defaultValue: 'Are you sure you want to delete "{{name}}"? This action cannot be undone.' }),
      confirmLabel: t('businessDirectory:myBusinesses.delete', 'Delete'),
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await deleteListing(listing.id);
      success(
        t('businessDirectory:delete.successTitle', 'Deleted'),
        t('businessDirectory:delete.successMessage', 'Business listing has been deleted.'),
      );
    } catch {
      notifyError(
        t('businessDirectory:delete.errorTitle', 'Error'),
        t('businessDirectory:delete.errorMessage', 'Failed to delete listing. Please try again.'),
      );
    }
  }, [deleteListing, confirm, success, notifyError, t]);

  const createNew = useCallback(() => navigate(paths.businessListingNew()), []);

  return { editing, startEditing: setEditing, stopEditing, editSaved, view, remove, createNew };
}
