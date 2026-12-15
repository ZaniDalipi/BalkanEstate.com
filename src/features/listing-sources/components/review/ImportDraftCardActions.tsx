import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ImportedDraft } from '../../api/importReviewApi';

interface ImportDraftCardActionsProps {
  draft: ImportedDraft;
  busy: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onAccept: () => void;
  onReject: () => void;
  onRestore: () => void;
}

const btn = 'min-h-[44px] sm:min-h-0 px-3 py-1.5 text-sm rounded-lg border font-medium whitespace-nowrap disabled:opacity-50 transition-colors';

/**
 * The decision buttons under a draft card. On a phone they form a two-column
 * grid across the whole card, so nothing runs past its edge.
 */
const ImportDraftCardActions: React.FC<ImportDraftCardActionsProps> = ({
  draft, busy, onOpen, onEdit, onAccept, onReject, onRestore,
}) => {
  const { t } = useTranslation('listingFeeds');
  const isUpdate = draft.kind === 'update';
  const blocked = draft.blockingIssues.length > 0;

  return (
    <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:justify-end">
      <button type="button" onClick={onOpen} disabled={busy} className={`${btn} border-gray-200 bg-white hover:bg-gray-50`}>
        {t('review.openFull')}
      </button>
      {draft.status === 'pending' ? (
        <>
          <button type="button" onClick={onEdit} disabled={busy} className={`${btn} border-gray-200 bg-white hover:bg-gray-50`}>
            {t('review.edit')}
          </button>
          <button type="button" onClick={onReject} disabled={busy} className={`${btn} border-red-200 text-red-600 bg-white hover:bg-red-50`}>
            {t(isUpdate ? 'review.keepCurrent' : 'review.reject')}
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={busy || blocked}
            title={blocked ? t('review.blockingHint') : undefined}
            className={`${btn} border-primary bg-primary text-white hover:bg-primary-dark`}
          >
            {t(isUpdate ? 'review.applyUpdate' : 'review.publish')}
          </button>
        </>
      ) : (
        <button type="button" onClick={onRestore} disabled={busy} className={`${btn} border-gray-200 bg-white hover:bg-gray-50`}>
          {t('review.restore')}
        </button>
      )}
    </div>
  );
};

export default ImportDraftCardActions;
