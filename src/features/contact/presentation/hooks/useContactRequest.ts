import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { formDraftKey } from '@/src/shared/utils/formDraftStorage';
import { readContactTopic, toContactInquiry, type ContactFormData } from '../../domain/contact';
import { sendContactInquiry, uploadAdvertisingImage } from '../../data/contactApi';
import { useContactForm } from './useContactForm';

/**
 * The contact page's form: prefilled for an advertising request
 * (?topic=advertise) or a listing report (?topic=report&listing=<url>), with
 * the optional ad image upload and the submit that sends the inquiry.
 */
export function useContactRequest() {
  const { t } = useTranslation('contact');
  const userId = useAppContext().state.currentUser?.id;

  // Reports go to support, which reviews them; they need no separate backend category.
  const { topic, listing } = readContactTopic(window.location.search);
  const overrides = topic === 'advertise'
    ? {
        subject: 'advertising',
        adPage: 'all',
        adPlacement: 'in-content',
        message: t('contact:advertising.prefill', "Hi, I'd like to advertise on BalkanEstate. Please send me your ad placements and pricing."),
      }
    : topic === 'report'
      ? {
          subject: 'support',
          message: `${t('contact:report.prefill', 'I want to report a listing that looks inaccurate, misleading or fraudulent.')}\n${
            listing ? `${t('contact:report.listing', 'Listing')}: ${listing}\n` : ''
          }${t('contact:report.reason', 'What is wrong with it')}: `,
        }
      : undefined;

  // A message started from an ad or report link has its own prefill; only the plain form keeps a draft.
  const form = useContactForm(overrides, overrides ? null : formDraftKey('contact', userId));
  const { setField, handleSubmit } = form;

  const [isAdImageUploading, setIsAdImageUploading] = useState(false);
  const onAdImageSelect = useCallback(async (file: File) => {
    setIsAdImageUploading(true);
    try {
      const { url } = await uploadAdvertisingImage(file);
      setField('adImageUrl', url);
    } catch {
      /* silently ignore — the creative is optional */
    } finally {
      setIsAdImageUploading(false);
    }
  }, [setField]);
  const onAdImageClear = useCallback(() => setField('adImageUrl', undefined), [setField]);

  const onSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit(async (data: ContactFormData) => {
      await sendContactInquiry(toContactInquiry(data));
    });
  }, [handleSubmit]);

  return { form, isAdImageUploading, onAdImageSelect, onAdImageClear, onSubmit };
}
