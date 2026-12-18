import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  sourceName: string;
  stopping?: boolean;
  onStop: () => void;
  className?: string;
}

/**
 * "Stop" for a fetch that is running. Nothing is lost: what the fetch read
 * is kept, and the feed then offers to continue from there.
 */
const FetchStopButton: React.FC<Props> = ({ sourceName, stopping = false, onStop, className = '' }) => {
  const { t } = useTranslation('listingFeeds');
  return (
    <button
      type="button"
      onClick={onStop}
      disabled={stopping}
      aria-label={t('preview.stopAria', { name: sourceName, defaultValue: 'Stop fetching {{name}}' })}
      className={`inline-flex min-h-11 flex-shrink-0 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 pointer-fine:min-h-8 ${className}`}
    >
      <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-[2px] bg-current" />
      {stopping
        ? t('preview.stopping', { defaultValue: 'Stopping…' })
        : t('preview.stop', { defaultValue: 'Stop' })}
    </button>
  );
};

export default FetchStopButton;
