import React from 'react';
import { useTranslation } from 'react-i18next';

interface ConsentCompactViewProps {
  lang: string;
  onDismiss: () => void;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onCustomize: () => void;
}

/** Main banner view — compact: what cookies are for, Accept and Reject with equal weight, Customize. */
export const ConsentCompactView: React.FC<ConsentCompactViewProps> = ({ lang, onDismiss, onAcceptAll, onRejectAll, onCustomize }) => {
  const { t } = useTranslation(['common']);
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5">
        <svg className="w-4 h-4 mt-0.5 text-amber-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-xs text-gray-600 leading-snug">
          <span className="font-semibold text-gray-900">
            {t('common:cookies.title', 'We use cookies')}
          </span>
          {' — '}
          {t('common:cookies.shortDescription', 'to improve your experience and analyze traffic.')}
          {' '}
          <a
            href={`/${lang}/cookies`}
            className="text-primary hover:underline font-medium whitespace-nowrap"
          >
            {t('common:cookies.learnMore', 'Learn more')}
          </a>
        </p>
        <button
          onClick={onDismiss}
          className="-mt-1 -mr-1 p-1 text-gray-400 hover:text-gray-700 rounded flex-shrink-0"
          aria-label={t('common:cookies.close', 'Close without accepting — only essential cookies will be used')}
          title={t('common:cookies.close', 'Close without accepting — only essential cookies will be used')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      {/* Accepting and refusing are given equal weight — refusing must be as easy as accepting. */}
      <div className="flex items-center gap-2">
        <button
          onClick={onAcceptAll}
          className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-primary hover:bg-primary-dark rounded-lg transition-colors"
        >
          {t('common:cookies.acceptAll', 'Accept All')}
        </button>
        <button
          onClick={onRejectAll}
          className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
        >
          {t('common:cookies.rejectAll', 'Reject All')}
        </button>
      </div>
      <button
        onClick={onCustomize}
        className="w-full text-xs font-medium text-gray-500 hover:text-gray-700 underline underline-offset-2 transition-colors"
      >
        {t('common:cookies.customize', 'Customize')}
      </button>
    </div>
  );
};
