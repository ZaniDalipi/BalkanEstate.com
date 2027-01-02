import { dateLocale } from '@/src/shared/utils/dateText';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  acceptedAt?: string | null;
  onAdd: () => void;
}

/** Title, alpha badge, terms date, "Add feed" and the data-quality notice. */
const FeedsHeader: React.FC<Props> = ({ acceptedAt, onAdd }) => {
  const { t } = useTranslation('listingFeeds');

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">{t('title')}</h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-800">
              <span className="inline-block h-1.5 w-1.5  rounded-full bg-amber-500 motion-reduce:animate-none" />
              {t('ui.myListingFeeds.alpha', 'Alpha')}
            </span>
          </div>
          <p className="text-sm text-gray-600">{t('description')}</p>
          {acceptedAt && (
            <p className="mt-1 text-xs text-gray-400">
              {t('termsAcceptedOn', 'Terms accepted on')}{' '}
              {new Date(acceptedAt).toLocaleDateString(dateLocale(), { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="min-h-11 w-full flex-shrink-0 rounded-xl bg-primary px-4 py-2 font-semibold text-white transition-colors hover:bg-primary-dark sm:w-auto"
        >
          {t('addFeed')}
        </button>
      </div>

      <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-800 sm:px-4">
        <SoftIcon name="info" className="h-5 w-5 flex-shrink-0" />
        <span className="min-w-0">
          <strong>{t('alphaNoticeTitle', 'Alpha feature — review all imported data.')}</strong>{' '}
          {t('alphaNoticeBody',
            'Imported prices, areas, and descriptions may be inaccurate. Always verify and edit each property before publishing.'
          )}
        </span>
      </div>
    </>
  );
};

export default FeedsHeader;
