import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { useAppContext } from '@/context/AppContext';
import { useUpdateBusinessListing, useUploadBusinessLogo, useUploadBusinessBanner } from '../hooks';
import { useBusinessListingForm } from '../hooks/useBusinessListingForm';
import { buildUpdatePayload, listingToValues } from '../../domain/listingForm';
import { businessEditDraftKey } from './drafts/businessDrafts';
import BusinessListingForm from './listingForm/BusinessListingForm';
import { EDIT_VARIANT } from './listingForm/listingFormVariant';

interface EditBusinessListingFormProps {
  listing: BusinessListing;
  onBack: () => void;
  onSuccess: () => void;
}

/** Changes to a published listing, kept as a draft on this device until they are saved. */
const EditBusinessListingForm: React.FC<EditBusinessListingFormProps> = ({ listing, onBack, onSuccess }) => {
  const { t } = useTranslation('businessDirectory');
  const { state } = useAppContext();
  const userId = state.currentUser?.id;
  const { updateListing, isLoading, error } = useUpdateBusinessListing();
  const { uploadLogo } = useUploadBusinessLogo();
  const { uploadBanner } = useUploadBusinessBanner();
  const [baseline] = useState(() => listingToValues(listing));
  const [images] = useState(() => ({ logoUrl: listing.logoUrl || null, bannerUrl: listing.bannerUrl || null }));

  const form = useBusinessListingForm({
    draftKey: userId ? businessEditDraftKey(listing.id, userId) : null,
    baseline,
    withStatus: true,
    showHoursIfSet: true,
    images,
    save: async values => {
      await updateListing({ id: listing.id, data: buildUpdatePayload(values) });
      return listing.id;
    },
    upload: { logo: (id, file) => uploadLogo({ id, file }), banner: (id, file) => uploadBanner({ id, file }) },
    isSaving: isLoading,
    saveError: error,
    onSuccess,
  });

  return (
    <BusinessListingForm
      form={form}
      variant={EDIT_VARIANT}
      withStatus
      header={{
        title: t('edit.title', { defaultValue: 'Edit Your Listing' }),
        subtitle: t('edit.subtitle', { defaultValue: 'Update your business information' }),
        backLabel: t('edit.backToListing', { defaultValue: 'Back to Listing' }),
        onBack,
        gridId: 'edit-form-grid',
      }}
      actions={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={form.busy}
            className="flex-1 py-3.5 border-2 border-neutral-300 text-neutral-700 font-bold rounded-xl hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-base"
          >
            {t('edit.cancel', { defaultValue: 'Cancel' })}
          </button>
          <button
            type="submit"
            disabled={form.busy}
            aria-busy={form.isSubmitting}
            className="flex-[2] py-3.5 bg-gradient-to-r from-primary to-blue-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.99] text-base"
          >
            {form.busy ? t('edit.saving', { defaultValue: 'Saving...' }) : t('edit.save', { defaultValue: 'Save Changes' })}
          </button>
        </div>
      }
    />
  );
};

export default EditBusinessListingForm;
