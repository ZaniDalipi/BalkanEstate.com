import React from 'react';
import { useTranslation } from 'react-i18next';
import { externalListingSource } from '../utils/externalListingSource';

interface ExternalSourceBadgeProps {
  source?: string;
  sourceUrl?: string;
  variant?: 'badge' | 'link';
  className?: string;
}

/**
 * Visible marker on properties imported from external real-estate sites
 * by the universal-listings ingestion pipeline.
 *
 * `variant="badge"` — compact pill, used inside property cards; shown only
 *   when the site has a name a visitor recognises.
 * `variant="link"` — "View original listing on …", opening the original in a
 *   new tab, used on the property details page; shown only with a link.
 */
const ExternalSourceBadge: React.FC<ExternalSourceBadgeProps> = ({
  source,
  sourceUrl,
  variant = 'badge',
  className = '',
}) => {
  const { t } = useTranslation(['property']);
  if (!source) return null;
  const { site, url } = externalListingSource(source, sourceUrl);

  if (variant === 'link') {
    if (!url) return null;
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener nofollow noreferrer"
        className={`inline-flex items-center gap-1 text-xs text-gray-600 hover:text-blue-600 underline ${className}`}
      >
        {site
          ? t('source.viewOriginalOn', 'View original listing on {{site}}', { site })
          : t('source.viewOriginalListing', 'View original listing')}
      </a>
    );
  }

  if (!site) return null;
  const label = t('source.listedOn', 'Listed on {{source}}', { source: site });
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200 ${className}`}
      title={label}
    >
      {label}
    </span>
  );
};

export default ExternalSourceBadge;
