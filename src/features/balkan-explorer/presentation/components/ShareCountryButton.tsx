import React from 'react';
import { useTranslation } from 'react-i18next';
import { EXPLORER_SECTION_ID, countryShareUrl } from '../../domain/explorerShareLink';
import { useShareLink } from '../hooks/useShareLink';

interface Props {
  countryKey: string;
  countryName: string;
  className: string;
}

/** Shares a link that opens the home page with this country chosen on the map. */
export const ShareCountryButton: React.FC<Props> = ({ countryKey, countryName, className }) => {
  const { t } = useTranslation('home');
  const { result, share } = useShareLink();
  const onShare = () => {
    void share(countryShareUrl(window.location, countryKey, EXPLORER_SECTION_ID), t('explorer.shareTitle', 'Properties in {{country}}', { country: countryName }));
  };
  return (
    <span className="relative inline-flex">
      <button type="button" onClick={onShare} className={`${className} inline-flex items-center gap-2`}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
        </svg>
        {result === 'copied' ? t('explorer.linkCopied', 'Link copied') : t('explorer.share', 'Share')}
      </button>
      <span role="status" className="sr-only">
        {result === 'copied' ? t('explorer.linkCopied', 'Link copied') : ''}
      </span>
      {result === 'failed' && (
        <span role="alert" className="absolute left-0 top-full mt-1 whitespace-nowrap text-xs text-red-700">{t('explorer.shareFailed', 'The link could not be copied')}</span>
      )}
    </span>
  );
};
