import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ViewingAnswer, ViewingStatus } from '../../../domain/viewingRequest';

interface Props {
  status: ViewingStatus;
  past: boolean;
  busy: boolean;
  onAnswer: (status: ViewingAnswer) => void;
  onDecline: () => void;
}

const SOFT = 'px-5 py-2 bg-white/50 backdrop-blur-sm text-sm font-semibold rounded-xl transition-all disabled:opacity-50';
const CHECK = 'M5 13l4 4L19 7';
const CROSS = 'M6 18L18 6M6 6l12 12';
const Glyph: React.FC<{ d: string }> = ({ d }) => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);

/** What the seller can do next: approve, decline or complete a pending request; complete or cancel a confirmed one. */
const ViewingActions: React.FC<Props> = ({ status, past, busy, onAnswer, onDecline }) => {
  const { t } = useTranslation(['property']);

  if (status === 'pending') {
    return (
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          onClick={() => onAnswer('confirmed')}
          disabled={busy}
          className="px-5 py-2 bg-green-500/80 backdrop-blur-sm text-white text-sm font-semibold rounded-xl hover:bg-green-600 transition-all shadow-md shadow-green-500/20 border border-green-400/30 disabled:opacity-50"
        >
          {busy ? (
            <span className="flex items-center gap-2">
              <span className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white" />
              {t('property:viewings.approving', 'Approving...')}
            </span>
          ) : (
            <span className="flex items-center gap-1.5"><Glyph d={CHECK} />{t('property:viewings.approve', 'Approve')}</span>
          )}
        </button>
        <button onClick={onDecline} disabled={busy} className={`${SOFT} text-red-600 hover:bg-red-50/60 border border-red-200/40`}>
          <span className="flex items-center gap-1.5"><Glyph d={CROSS} />{t('property:viewings.decline', 'Decline')}</span>
        </button>
        {!past && (
          <button onClick={() => onAnswer('completed')} disabled={busy} className={`${SOFT} text-blue-600 hover:bg-blue-50/60 border border-blue-200/40`}>
            {t('property:viewings.markCompleted', 'Mark Completed')}
          </button>
        )}
      </div>
    );
  }

  if (status === 'confirmed') {
    return (
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          onClick={() => onAnswer('completed')}
          disabled={busy}
          className="px-5 py-2 bg-blue-500/80 backdrop-blur-sm text-white text-sm font-semibold rounded-xl hover:bg-blue-600 transition-all shadow-md shadow-blue-500/20 border border-blue-400/30 disabled:opacity-50"
        >
          {busy ? t('property:viewings.updating', 'Updating...') : t('property:viewings.markCompleted', 'Mark Completed')}
        </button>
        <button onClick={onDecline} disabled={busy} className={`${SOFT} text-red-600 hover:bg-red-50/60 border border-red-200/40`}>
          {t('property:viewings.cancelViewing', 'Cancel Viewing')}
        </button>
      </div>
    );
  }

  return null;
};

export default ViewingActions;
