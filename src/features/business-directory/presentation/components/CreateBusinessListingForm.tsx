import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingType } from '@/src/shared/types/businessListing.types';
import { useAppContext } from '@/context/AppContext';
import { useCreateBusinessListing, useUploadBusinessLogo, useUploadBusinessBanner } from '../hooks';
import { useBusinessListingForm } from '../hooks/useBusinessListingForm';
import { buildCreatePayload, emptyListingValues } from '../../domain/listingForm';
import { businessCreateDraftKey } from './drafts/businessDrafts';
import BusinessListingForm from './listingForm/BusinessListingForm';
import { CREATE_VARIANT } from './listingForm/listingFormVariant';

interface CreateBusinessListingFormProps {
  onBack: () => void;
  onSuccess: () => void;
  /** Listing type to start on (from the link that opened the form); wins over a restored draft's. */
  initialType?: ListingType;
}

const NO_IMAGES = { logoUrl: null, bannerUrl: null };

/** A new business or individual listing, kept as a draft on this device until it is created. */
const CreateBusinessListingForm: React.FC<CreateBusinessListingFormProps> = ({ onBack, onSuccess, initialType }) => {
  const { t } = useTranslation('businessDirectory');
  const { state } = useAppContext();
  const currentUser = state.currentUser;
  const { createListing, isLoading, error } = useCreateBusinessListing();
  const { uploadLogo } = useUploadBusinessLogo();
  const { uploadBanner } = useUploadBusinessBanner();
  const [baseline] = useState(() => emptyListingValues(currentUser?.phone || '', currentUser?.email || ''));

  const form = useBusinessListingForm({
    draftKey: currentUser?.id ? businessCreateDraftKey(currentUser.id) : null,
    baseline,
    initialType,
    withStatus: false,
    showHoursIfSet: false,
    images: NO_IMAGES,
    save: async values => (await createListing(buildCreatePayload(values))).listing?.id,
    upload: { logo: (id, file) => uploadLogo({ id, file }), banner: (id, file) => uploadBanner({ id, file }) },
    isSaving: isLoading,
    saveError: error,
    onSuccess,
  });

  return (
    <BusinessListingForm
      form={form}
      variant={CREATE_VARIANT}
      withStatus={false}
      header={{ title: t('form.title'), subtitle: t('form.subtitle'), backLabel: t('detail.backToDirectory'), onBack, gridId: 'form-grid' }}
      actions={
        <button
          type="submit"
          disabled={form.busy}
          aria-busy={form.isSubmitting}
          className="w-full py-3.5 bg-gradient-to-r from-primary to-blue-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.99] text-base"
        >
          {form.busy ? t('form.submitting') : t('form.submit')}
        </button>
      }
    />
  );
};

export default CreateBusinessListingForm;
