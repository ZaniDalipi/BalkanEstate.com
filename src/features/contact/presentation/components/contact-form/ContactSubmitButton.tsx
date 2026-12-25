import React from 'react';
import { useTranslation } from 'react-i18next';

/** Send, or a spinner while sending. */
export const ContactSubmitButton: React.FC<{ isSubmitting: boolean }> = ({ isSubmitting }) => {
  const { t } = useTranslation(['contact', 'common']);
  return (
    <button
      type="submit"
      disabled={isSubmitting}
      className="w-full py-3.5 px-6 bg-primary text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2 active:scale-[0.98]"
    >
      {isSubmitting ? (
        <>
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          {t('contact:form.sending', 'Sending...')}
        </>
      ) : (
        <>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          {t('contact:form.submit', 'Send Message')}
        </>
      )}
    </button>
  );
};
