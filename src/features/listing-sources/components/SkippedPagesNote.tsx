import React from 'react';
import { useTranslation } from 'react-i18next';
import { skipSummary, type PageSkips, type SkipReason } from '../utils/pageSkips';

interface SkippedPagesNoteProps {
  skipped?: PageSkips;
  className?: string;
}

const REASON_DEFAULTS: Record<SkipReason, string> = {
  noListingData: 'no listing data: {{count}}',
  otherType: 'not a listing type: {{count}}',
  blocked: 'blocked by a bot check: {{count}}',
  rateLimited: 'rate-limited by the site: {{count}}',
  loadFailed: "couldn't load: {{count}}",
};

/**
 * Pages a fetch read but left out, and why: "Pages skipped: 14 — no listing
 * data: 12 · couldn't load: 2". Nothing when every page was a listing.
 */
const SkippedPagesNote: React.FC<SkippedPagesNoteProps> = ({ skipped, className = '' }) => {
  const { t } = useTranslation(['listingFeeds']);
  const { total, reasons } = skipSummary(skipped);
  if (total === 0) return null;

  const why = reasons
    .map(({ reason, count }) =>
      t(`listingFeeds:preview.skipReason.${reason}`, { count, defaultValue: REASON_DEFAULTS[reason] })
    )
    .join(' · ');

  return (
    <span className={`block text-xs text-amber-800 tabular-nums ${className}`}>
      {t('listingFeeds:preview.skipped', { count: total, defaultValue: 'Pages skipped: {{count}}' })}
      {' — '}
      {why}
    </span>
  );
};

export default SkippedPagesNote;
