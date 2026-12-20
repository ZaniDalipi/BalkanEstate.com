import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FeedRowState } from '../../../domain/feedRowState';
import FeedSpinner from './FeedSpinner';

interface Props {
  enabled: boolean;
  state: FeedRowState;
  isRunning: boolean;
  isToggling: boolean;
  isClearing: boolean;
  isDeleting: boolean;
  onRun: () => void;
  onToggleEnabled: () => void;
  onClearImports: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

// 44px touch targets on touch screens; compact where there is a mouse.
const BTN =
  'inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors disabled:opacity-50 pointer-fine:min-h-9';
const OUTLINE = `${BTN} border border-gray-200 bg-white text-gray-800 hover:bg-gray-50`;

/**
 * The row's buttons. In a narrow card they sit in a two-column grid under the
 * details (the fetch button across the top), in a wider one they wrap in a row,
 * and beside the details once the card is wide enough for both.
 */
const FeedRowActions: React.FC<Props> = ({
  enabled, state, isRunning, isToggling, isClearing, isDeleting,
  onRun, onToggleEnabled, onClearImports, onEdit, onDelete,
}) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const fetching = isRunning || state.fetchingPreview;
  const runLabel = isRunning
    ? t('listingFeeds:running')
    : state.fetchingPreview
      ? t('listingFeeds:preview.fetchingShort')
      : t('listingFeeds:runNow');

  return (
    <div className="grid grid-cols-2 gap-2 @md:flex @md:flex-wrap @3xl:w-64 @3xl:flex-shrink-0 @3xl:justify-end">
      <button
        type="button"
        onClick={onRun}
        disabled={state.locked}
        className={`${BTN} col-span-2 bg-primary font-semibold text-white hover:bg-primary-dark`}
      >
        {fetching && <FeedSpinner />}
        <span className="truncate">{runLabel}</span>
      </button>

      <button type="button" onClick={onToggleEnabled} disabled={isToggling || state.busy} className={OUTLINE}>
        {isToggling && <FeedSpinner />}
        <span className="truncate">{enabled ? t('listingFeeds:disable') : t('listingFeeds:enable')}</span>
      </button>

      <button type="button" onClick={onEdit} disabled={state.busy} className={OUTLINE}>
        <span className="truncate">{t('common:edit')}</span>
      </button>

      {state.hasImports && (
        <button
          type="button"
          onClick={onClearImports}
          disabled={isClearing || isRunning || state.busy}
          title={t('listingFeeds:clearImportsTooltip')}
          className={`${BTN} border border-amber-200 bg-white text-amber-700 hover:bg-amber-50`}
        >
          {isClearing && <FeedSpinner />}
          <span className="truncate">{t('listingFeeds:clearImports')}</span>
        </button>
      )}

      <button
        type="button"
        onClick={onDelete}
        disabled={state.busy || isRunning}
        className={`${BTN} border border-red-200 bg-white text-red-600 even:col-span-2 hover:bg-red-50`}
      >
        {isDeleting && <FeedSpinner />}
        <span className="truncate">{t('common:delete')}</span>
      </button>
    </div>
  );
};

export default FeedRowActions;
