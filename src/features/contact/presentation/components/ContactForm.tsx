/**
 * ContactForm Component
 * Glass-styled contact form with floating labels and validation
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ContactFormData, ContactFormErrors } from '../../domain/contact';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { handleFormEnterKey } from '@/src/shared/utils/formEnterKey';
import SubmitShortcutHint from '@/src/shared/components/forms/SubmitShortcutHint';
import { errorClasses } from './contact-form/contactFormClasses';
import { ContactTextField } from './contact-form/ContactTextField';
import { SubjectSelect } from './contact-form/SubjectSelect';
import { AdvertisingFields } from './contact-form/AdvertisingFields';
import { MessageField } from './contact-form/MessageField';
import { ContactSubmitButton } from './contact-form/ContactSubmitButton';

interface ContactFormProps {
  formData: ContactFormData;
  errors: ContactFormErrors;
  isSubmitting: boolean;
  submitError: string | null;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onPhoneChange?: (fullPhone: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  /** Advertising creative upload (only used when subject === 'advertising'). */
  onAdImageSelect?: (file: File) => void;
  onAdImageClear?: () => void;
  isAdImageUploading?: boolean;
}

const ContactForm: React.FC<ContactFormProps> = ({
  formData,
  errors,
  isSubmitting,
  submitError,
  onChange,
  onPhoneChange = () => {},
  onSubmit,
  onAdImageSelect,
  onAdImageClear,
  isAdImageUploading = false,
}) => {
  const { t } = useTranslation(['contact', 'common']);
  const isAdvertising = formData.subject === 'advertising';

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate onKeyDown={handleFormEnterKey}>
      {submitError && (
        <div className="p-3 bg-red-50/80 backdrop-blur-sm border border-red-200/60 rounded-xl" role="alert">
          <p className="text-red-700 text-sm">{submitError}</p>
        </div>
      )}

      {/* Name */}
      <ContactTextField
        id="contact-name"
        name="name"
        type="text"
        value={formData.name}
        label={t('contact:form.name', 'Full Name')}
        autoComplete="name"
        error={errors.name}
        onChange={onChange}
      />

      {/* Email */}
      <ContactTextField
        id="contact-email"
        name="email"
        type="email"
        value={formData.email}
        label={t('contact:form.email', 'Email Address')}
        autoComplete="email"
        error={errors.email}
        onChange={onChange}
      />

      {/* Phone (optional) */}
      <div>
        <label htmlFor="contact-phone" className="block text-sm font-medium text-neutral-600 mb-1.5">
          {t('contact:form.phone', 'Phone (optional)')}
        </label>
        <PhoneInput
          id="contact-phone"
          value={formData.phone}
          onChange={onPhoneChange}
          error={errors.phone}
          disabled={isSubmitting}
        />
        {errors.phone && (
          <p id="phone-error" className={errorClasses}>{errors.phone}</p>
        )}
      </div>

      {/* Subject */}
      <SubjectSelect value={formData.subject} error={errors.subject} onChange={onChange} />

      {/* Advertising details — only when the subject is "advertising" */}
      {isAdvertising && (
        <AdvertisingFields
          formData={formData}
          onChange={onChange}
          onAdImageSelect={onAdImageSelect}
          onAdImageClear={onAdImageClear}
          isAdImageUploading={isAdImageUploading}
        />
      )}

      {/* Message */}
      <MessageField value={formData.message} error={errors.message} onChange={onChange} />

      {/* Submit Button */}
      <ContactSubmitButton isSubmitting={isSubmitting} />
      <SubmitShortcutHint className="-mt-3" />

      <p className="text-xs text-neutral-400 text-center">
        {t('contact:form.privacyNote', 'By submitting, you agree to our Privacy Policy. We will never share your information.')}
      </p>
    </form>
  );
};

export default ContactForm;
