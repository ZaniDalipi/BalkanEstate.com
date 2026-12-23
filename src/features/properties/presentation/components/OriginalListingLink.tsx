import React from 'react';
import { useTranslation } from 'react-i18next';
import { originalListingUrl } from '../../domain/originalListingUrl';

interface OriginalListingLinkProps {
  sourceUrl?: string;
  className?: string;
}

/**
 * "View original listing" on properties imported from external real-estate
 * sites, opening the original page in a new tab. Shows nothing without a
 * usable address.
 */
const OriginalListingLink: React.FC<OriginalListingLinkProps> = ({ sourceUrl, className = '' }) => {
  const { t } = useTranslation(['property']);
  const url = originalListingUrl(sourceUrl);
  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener nofollow noreferrer"
      className={`inline-flex items-center gap-1 text-xs text-gray-600 hover:text-blue-600 underline ${className}`}
    >
      {t('source.viewOriginalListing', 'View original listing')}
    </a>
  );
};

export default OriginalListingLink;
