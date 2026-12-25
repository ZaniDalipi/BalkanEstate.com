import React from 'react';
import { useTranslation } from 'react-i18next';
import { inputClasses, labelClasses, errorClasses } from './contactFormClasses';

interface Props {
  value: string;
  error?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
}

/** The message, with its error and the character count. */
export const MessageField: React.FC<Props> = ({ value, error, onChange }) => {
  const { t } = useTranslation(['contact', 'common']);
  return (
    <div className="relative">
      <textarea
        id="contact-message"
        name="message"
        value={value}
        onChange={onChange}
        rows={5}
        className={`${inputClasses} resize-none ${error ? 'border-red-300 focus:ring-red-200' : ''}`}
        placeholder=" "
        aria-invalid={!!error}
        aria-describedby={error ? 'message-error' : undefined}
      />
      <label htmlFor="contact-message" className={`${labelClasses} peer-placeholder-shown:top-6`}>
        {t('contact:form.message', 'Your Message')} *
      </label>
      <div className="flex justify-between items-center mt-1 mx-1">
        {error ? (
          <p id="message-error" className={errorClasses}>{error}</p>
        ) : (
          <span />
        )}
        <span className="text-xs text-neutral-400">
          {value.length}/2000
        </span>
      </div>
    </div>
  );
};
