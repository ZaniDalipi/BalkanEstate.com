import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingSource } from '../../../data/listingSourceApi';
import { formatLastRun } from '../../../domain/feedRowState';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';

const BADGE = 'shrink-0 rounded-full px-2 py-0.5 text-xs';

/** The feed's name, type, state, address and counters. */
const FeedRowSummary: React.FC<{ source: ListingSource }> = ({ source }) => {
  const { t, i18n } = useTranslation('listingFeeds');
  const showUrl = Boolean(source.baseUrl) && !source.baseUrl.startsWith('manual://');

  return (
    <>
      <div className="mb-1 flex min-w-0 flex-wrap items-center gap-2">
        <h3 className="min-w-0 max-w-full truncate font-semibold text-gray-900">{source.name}</h3>
        <span className={`${BADGE} bg-gray-100 uppercase tracking-wide text-gray-700`}>{source.adapterType}</span>
        <span className={`${BADGE} ${source.enabled ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
          {source.enabled ? t('enabled') : t('disabled')}
        </span>
      </div>

      {showUrl && (
        <a
          href={source.baseUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block break-all text-xs text-blue-600 hover:underline"
        >
          {source.baseUrl}
        </a>
      )}

      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-500 @md:flex @md:flex-wrap">
        <Stat label={t('imported')} value={source.listingsImported} />
        <Stat label={t('updated')} value={source.listingsUpdated} />
        <Stat label={t('failed')} value={source.listingsFailed} />
        <Stat label={t('lastRun')} value={formatLastRun(source.lastRunAt, toIntlLocale(i18n.language))} />
      </dl>
    </>
  );
};

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex min-w-0 gap-1">
    <dt className="shrink-0">{label}:</dt>
    <dd className="truncate font-semibold text-gray-700">{value}</dd>
  </div>
);

export default FeedRowSummary;
