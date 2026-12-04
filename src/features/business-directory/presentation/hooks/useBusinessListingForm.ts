import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingType } from '@/src/shared/types/businessListing.types';
import { parsePhoneValue } from '@/src/shared/components/ui/PhoneInput';
import { useFormDraft, useDraftAutosave } from '@/src/shared/hooks/useFormDraft';
import { useSubmitGuard } from '@/src/shared/hooks/useSubmitGuard';
import {
  firstInvalidField, hasHours, requiredMessageKey,
  type FieldErrorKey, type ListingEditValues, type ListingFormValues,
} from '../../domain/listingForm';
import { useListingFields } from './useListingFields';
import { useListingImages, type ImageProblem } from './useListingImages';

/** A draft: the form's values, plus the visibility when the form edits a published listing. */
type ListingDraft = ListingFormValues & { isActive?: boolean };

export interface ListingFormSetup {
  /** Where the draft is kept on this device (none when signed out). */
  draftKey: string | null;
  /** Where the form starts without a draft, and where "Start over" returns. Must be stable. */
  baseline: ListingDraft;
  /** Listing type to start on; wins over a restored draft's. */
  initialType?: ListingType;
  /** The edit form shows and saves the listing's visibility. */
  withStatus: boolean;
  /** The edit form opens the hours when any are set. */
  showHoursIfSet: boolean;
  images: { logoUrl: string | null; bannerUrl: string | null };
  /** Saves the listing; resolves to the id the logo and banner are uploaded to. */
  save: (values: ListingEditValues) => Promise<string | undefined>;
  upload: { logo: (id: string, file: File) => Promise<unknown>; banner: (id: string, file: File) => Promise<unknown> };
  isSaving: boolean;
  saveError: unknown;
  onSuccess: () => void;
}

/**
 * The business listing form: its fields, the draft kept on this device, the
 * validation (scrolling to the first missing field), and the save, sent once
 * however often it is clicked, with the images uploaded after it.
 */
export function useBusinessListingForm(setup: ListingFormSetup) {
  const { t } = useTranslation('businessDirectory');
  const { run: runSubmit, isSubmitting } = useSubmitGuard();
  const draft = useFormDraft<ListingDraft>(setup.draftKey);
  const start = draft.restored ?? setup.baseline;

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<FieldErrorKey | null>(null);
  const clearErrors = useCallback(() => { setFormError(null); setFieldError(null); }, []);
  const onImageProblem = useCallback((key: ImageProblem) => setFormError(t(key)), [t]);

  const fields = useListingFields({ ...start, listingType: setup.initialType ?? start.listingType }, clearErrors);
  const images = useListingImages(setup.images, onImageProblem, clearErrors);
  const [isActive, setIsActive] = useState(start.isActive ?? true);
  const [showHours, setShowHours] = useState(setup.showHoursIfSet && hasHours(start.formData.businessHours));

  const fieldRefs = {
    name: useRef<HTMLInputElement>(null),
    category: useRef<HTMLDivElement>(null),
    contactPhone: useRef<HTMLInputElement>(null),
    country: useRef<HTMLSelectElement>(null),
    city: useRef<HTMLSelectElement>(null),
  };

  const isDirty = useDraftAutosave<ListingDraft>(
    draft,
    setup.withStatus ? { ...fields.values, isActive } : fields.values,
    setup.baseline,
  );

  const discardDraft = useCallback(() => {
    draft.discard();
    fields.applyValues(setup.baseline);
    if (setup.baseline.isActive !== undefined) setIsActive(setup.baseline.isActive);
  }, [draft, fields, setup.baseline]);

  const showFieldError = (field: FieldErrorKey) => {
    setFormError(t(requiredMessageKey(field)));
    setFieldError(field);
    const ref = fieldRefs[field];
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => ref.current?.focus?.(), 400);
    }
  };

  const submit = async () => {
    clearErrors();
    const invalid = firstInvalidField(fields.formData, parsePhoneValue(fields.contactPhone).localDigits);
    if (invalid) { showFieldError(invalid); return; }
    try {
      const id = await setup.save({ ...fields.values, isActive });
      // A failed image upload does not undo the saved listing.
      if (id && images.logo.file) await setup.upload.logo(id, images.logo.file).catch(() => undefined);
      if (id && images.banner.file) await setup.upload.banner(id, images.banner.file).catch(() => undefined);
      draft.finish();
      setup.onSuccess();
    } catch (err) {
      setFormError((err instanceof Error && err.message) || t('form.errors.generic'));
    }
  };

  // One save at a time: a double click must not send the listing twice.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSubmit(submit);
  };

  const saveErrorMessage = setup.saveError instanceof Error ? setup.saveError.message : undefined;

  return {
    fields, images, fieldRefs, fieldError, isActive, setIsActive, showHours, setShowHours,
    displayError: formError || saveErrorMessage, clearErrors,
    draft, isDirty, discardDraft, handleSubmit,
    busy: setup.isSaving || isSubmitting, isSubmitting,
  };
}

export type BusinessListingFormState = ReturnType<typeof useBusinessListingForm>;
