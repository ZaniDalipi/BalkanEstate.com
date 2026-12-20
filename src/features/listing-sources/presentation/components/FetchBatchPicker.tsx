import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { FetchPlan } from '../../data/listingSourceApi';
import { BATCH_SIZES, batchChoice, withBatchChoice } from '../../domain/fetchBatch';

interface Props {
  plan: FetchPlan;
  onChange: (plan: FetchPlan) => void;
  disabled?: boolean;
}

/**
 * How much of a feed "Sync now" fetches: every listing on the site, or a
 * batch of N — optionally only the ones not imported yet, so a big site can
 * be brought in a batch at a time.
 */
const FetchBatchPicker: React.FC<Props> = ({ plan, onChange, disabled = false }) => {
  const { t } = useTranslation('listingFeeds');
  const selectId = useId();

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
      <label htmlFor={selectId} className="flex min-w-0 items-center gap-2">
        <span>{t('batch.label', { defaultValue: 'Fetch' })}</span>
        <select
          id={selectId}
          value={batchChoice(plan)}
          onChange={(e) => onChange(withBatchChoice(plan, e.target.value))}
          disabled={disabled}
          className="min-h-11 min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1 text-base text-gray-800 pointer-fine:min-h-0 pointer-fine:text-xs focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
        >
          <option value="all">{t('batch.all', { defaultValue: 'All listings' })}</option>
          {BATCH_SIZES.map((size) => (
            <option key={size} value={size}>
              {t('batch.size', { count: size, defaultValue: '{{count}} listings' })}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-h-11 pointer-fine:min-h-0 cursor-pointer select-none items-center gap-2">
        <input
          type="checkbox"
          checked={plan.newOnly === true}
          onChange={(e) => onChange({ ...plan, newOnly: e.target.checked })}
          disabled={disabled}
          className="h-4 w-4 flex-shrink-0 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/30"
        />
        <span>{t('batch.newOnly', { defaultValue: 'Skip listings I already have' })}</span>
      </label>
    </div>
  );
};

export default FetchBatchPicker;
