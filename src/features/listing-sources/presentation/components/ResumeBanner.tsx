import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FetchPlan } from '../../data/listingSourceApi';
import type { ResumeOffer } from '../../domain/resumeOffers';

interface Props {
  offers: ResumeOffer[];
  onContinueFetch: (plan: FetchPlan) => void;
  onContinueImport: () => void;
}

const BUTTON =
  'min-h-11 pointer-fine:min-h-0 w-full @md:w-auto shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700';

/** "Stopped at 340 of 872 — Continue": what a cut-off fetch or import left to do. */
const ResumeBanner: React.FC<Props> = ({ offers, onContinueFetch, onContinueImport }) => {
  const { t } = useTranslation('listingFeeds');
  if (offers.length === 0) return null;

  return (
    <div className="mt-2 space-y-2">
      {offers.map((offer) => (
        <div
          key={offer.kind}
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          <span className="min-w-0">{messageFor(offer, t)}</span>
          {offer.kind === 'fetch' ? (
            <button type="button" className={BUTTON} onClick={() => onContinueFetch(offer.plan)}>
              {offer.status === 'running'
                ? t('resume.showProgress', { defaultValue: 'Show progress' })
                : t('resume.continueFetch', { defaultValue: 'Continue fetching' })}
            </button>
          ) : (
            <button type="button" className={BUTTON} onClick={onContinueImport}>
              {t('resume.continueImport', { defaultValue: 'Continue import' })}
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

const messageFor = (offer: ResumeOffer, t: (key: string, opts: Record<string, unknown>) => string): string => {
  if (offer.kind === 'import') {
    return t('resume.importStopped', {
      count: offer.count,
      defaultValue: "{{count}} approved listings weren't imported yet — the import stopped before them.",
    });
  }
  if (offer.status === 'running') {
    return t('resume.fetchRunning', { defaultValue: 'A fetch of this feed is still running.' });
  }
  return t('resume.fetchStopped', {
    read: offer.read,
    found: offer.found,
    defaultValue: 'The last fetch stopped after reading {{read}} of {{found}} listings. What it read is saved — continuing picks up from there.',
  });
};

export default ResumeBanner;
