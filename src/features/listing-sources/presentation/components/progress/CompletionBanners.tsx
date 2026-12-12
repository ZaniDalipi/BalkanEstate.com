import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useOpenImportReview } from '../../hooks/useOpenImportReview';
import { ExternalLinkIcon } from './ExternalLinkIcon';

interface Props {
  reviewMode: boolean;
  queuedForReview: number;
  imported: number;
  incompleteCount: number;
  onClose: () => void;
}

/**
 * After a finished sync: listings waiting for review (user-owned feeds), or
 * the imported listings, with those missing details called out.
 */
const CompletionBanners: React.FC<Props> = ({ reviewMode, queuedForReview, imported, incompleteCount, onClose }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const openReview = useOpenImportReview();
  return (
    <>
      {reviewMode && queuedForReview > 0 && (
        <div className="bg-primary/5 border border-primary/30 rounded-xl px-4 py-3 flex gap-3">
          <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">{t('listingFeeds:review.syncQueuedTitle')}</p>
            <p className="text-xs text-gray-600 mt-0.5">{t('listingFeeds:review.syncQueuedBody', { count: queuedForReview })}</p>
            <button type="button" onClick={() => { onClose(); openReview(); }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary underline underline-offset-2 hover:text-primary-dark">
              {t('listingFeeds:review.bannerCta')} <ExternalLinkIcon />
            </button>
          </div>
        </div>
      )}
      {!reviewMode && imported > 0 && incompleteCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex gap-3">
          <SoftIcon name="warning" className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-900">{t('listingFeeds:incompleteListingsTitle')}</p>
            <p className="text-xs text-amber-700 mt-0.5">{t('listingFeeds:incompleteListingsBody', { count: incompleteCount })}</p>
            <button type="button" onClick={() => { onClose(); navigate(paths.account('listings')); }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-800 underline underline-offset-2 hover:text-amber-900">
              {t('listingFeeds:incompleteListingsReview')} <ExternalLinkIcon />
            </button>
          </div>
        </div>
      )}
      {!reviewMode && imported > 0 && !incompleteCount && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex gap-3">
          <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-emerald-900">{t('listingFeeds:incompleteListingsTitle')}</p>
            <p className="text-xs text-emerald-700 mt-0.5">{t('listingFeeds:incompleteListingsBodyGeneric')}</p>
            <button type="button" onClick={() => { onClose(); navigate(paths.account('listings')); }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900">
              {t('listingFeeds:incompleteListingsReview')} <ExternalLinkIcon />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default CompletionBanners;
