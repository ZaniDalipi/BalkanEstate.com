import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

// Inline ArrowLeftIcon to avoid importing all icons
const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

interface LegalPageHeaderProps {
  title: string;
  /** The translated "Last updated" label of this policy. */
  lastUpdatedLabel: string;
  lastUpdated: string;
}

/** A policy page's back button, title and date of its last change. */
const LegalPageHeader: React.FC<LegalPageHeaderProps> = ({ title, lastUpdatedLabel, lastUpdated }) => {
  const { t } = useTranslation(['common']);
  const handleBack = () => {
    navigate(paths.home(), { direction: 'back' });
  };
  return (
    <div className="mb-8">
      <button
        onClick={handleBack}
        className="flex items-center gap-2 text-gray-600 hover:text-primary transition-colors mb-4"
      >
        <ArrowLeftIcon className="w-5 h-5" />
        <span className="font-medium">{t('common:back', 'Back')}</span>
      </button>
      <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2 landscape:text-2xl">
        {title}
      </h1>
      <p className="text-gray-600">
        {lastUpdatedLabel}: {lastUpdated}
      </p>
    </div>
  );
};

export default LegalPageHeader;
