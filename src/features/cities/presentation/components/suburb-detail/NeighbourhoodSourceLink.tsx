import React from 'react';
import { useTranslation } from 'react-i18next';
import { sourceSiteName } from '../../../domain/sourceSiteName';

/** "About this neighbourhood · Wikipedia ↗" — the page the neighbourhood's data is tied to. */
const NeighbourhoodSourceLink: React.FC<{ url: string }> = ({ url }) => {
  const { t } = useTranslation();
  const site = sourceSiteName(url);
  if (!site) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center min-h-[44px] ml-6 text-[11px] font-medium text-blue-600 hover:underline"
    >
      {t('exploreCities:ui.suburbDetailPanel.aboutThisNeighbourhood', 'About this neighbourhood')} · {site} ↗
    </a>
  );
};

export default NeighbourhoodSourceLink;
