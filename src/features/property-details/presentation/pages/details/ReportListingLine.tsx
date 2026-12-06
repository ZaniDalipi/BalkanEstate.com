import React from 'react';
import { useTranslation } from 'react-i18next';
import { paths, withQuery } from '@/src/app/router/paths';
import { AppLink } from '@/src/app/router/AppLink';

/**
 * Listings are published by their owners and agents, not checked one by one, so every
 * visitor gets a direct way to flag a bad one.
 */
const ReportListingLine: React.FC<{ slug: string }> = ({ slug }) => {
  const { t } = useTranslation('property');
  return (
    <p className="w-full px-4 lg:px-6 mt-6 text-sm text-neutral-500">
      {t('property:report.prompt', 'Something wrong with this listing?')}{' '}
      <AppLink
        to={withQuery(paths.contact(), { topic: 'report', listing: `https://balkanestateai.com${paths.property(slug)}` })}
        className="font-medium text-primary-700 underline hover:text-primary-800"
        rel="nofollow"
      >
        {t('property:report.link', 'Report it to us')}
      </AppLink>
    </p>
  );
};

export default ReportListingLine;
