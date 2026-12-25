import React from 'react';
import { useTranslation } from 'react-i18next';
import { SUBJECT_OPTIONS } from '../../../domain/contactOptions';
import { inputClasses, errorClasses } from './contactFormClasses';

interface Props {
  value: string;
  error?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
}

/** The subject; picking "advertising" opens the ad details. */
export const SubjectSelect: React.FC<Props> = ({ value, error, onChange }) => {
  const { t } = useTranslation(['contact', 'common']);
  return (
    <div className="relative">
      <select
        id="contact-subject"
        name="subject"
        value={value}
        onChange={onChange}
        className={`${inputClasses} ${error ? 'border-red-300 focus:ring-red-200' : ''}`}
        aria-invalid={!!error}
        aria-describedby={error ? 'subject-error' : undefined}
      >
        {SUBJECT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey, (option as { fallback?: string }).fallback ?? option.value)}
          </option>
        ))}
      </select>
      <label htmlFor="contact-subject" className="absolute text-sm text-neutral-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white/70 backdrop-blur-sm px-2 start-3 rounded-md">
        {t('contact:form.subject', 'Subject')} *
      </label>
      {error && (
        <p id="subject-error" className={errorClasses}>{error}</p>
      )}
    </div>
  );
};
