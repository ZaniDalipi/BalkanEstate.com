import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { formatRequestedAt, isPastViewing, viewingPropertyTitle, type ViewingAnswer, type ViewingRequest } from '../../../domain/viewingRequest';
import { VIEWING_STATUS_STYLE } from './viewingStatusStyle';
import ViewingDetails from './ViewingDetails';
import DeclineReasonForm from './DeclineReasonForm';
import ViewingActions from './ViewingActions';

interface Props {
  viewing: ViewingRequest;
  now: Date;
  busy: boolean;
  /** Resolves true once the answer is saved. */
  onAnswer: (status: ViewingAnswer, cancelReason?: string) => Promise<boolean>;
}

/** One viewing request: the property, when and who, the visitor's note, and what the seller can do. */
const ViewingCard: React.FC<Props> = ({ viewing, now, busy, onAnswer }) => {
  const { t } = useTranslation(['property']);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const style = VIEWING_STATUS_STYLE[viewing.status];
  const title = viewingPropertyTitle(viewing.property);
  const openProperty = () => navigate(paths.property(viewing.property._id));
  const closeDecline = () => { setDeclining(false); setReason(''); };

  return (
    <div className={`bg-white/30 backdrop-blur-sm border border-white/40 rounded-2xl p-5 transition-all hover:shadow-md ${viewing.status === 'pending' ? 'ring-1 ring-amber-200/50' : ''}`}>
      <div className="flex flex-col sm:flex-row gap-4">
        {viewing.property?.imageUrl && (
          <button onClick={openProperty} className="w-full sm:w-24 h-32 sm:h-24 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer group">
            <img
              src={optimizeImageUrl(viewing.property.imageUrl, { width: 240 }) || viewing.property.imageUrl}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </button>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
            <div>
              <button onClick={openProperty} className="text-base font-semibold text-neutral-800 hover:text-primary transition-colors text-left">
                {title}
              </button>
              <p className="text-sm text-neutral-500">{[viewing.property?.city, viewing.property?.country].filter(Boolean).join(', ')}</p>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${style.bg} ${style.text} border border-current/10 self-start flex-shrink-0`}>
              <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
              {t(style.labelKey, style.defaultLabel)}
            </span>
          </div>

          <ViewingDetails viewing={viewing} now={now} />

          {viewing.visitorMessage && (
            <div className="bg-white/30 backdrop-blur-sm border border-white/30 rounded-xl p-3 mb-3">
              <p className="text-sm text-neutral-600 italic">"{viewing.visitorMessage}"</p>
            </div>
          )}

          {viewing.status === 'cancelled' && viewing.cancelReason && (
            <div className="bg-red-50/40 border border-red-200/30 rounded-xl p-3 mb-3">
              <p className="text-sm text-red-600"><strong>{t('property:viewings.reason', 'Reason:')}</strong> {viewing.cancelReason}</p>
            </div>
          )}

          {declining && (
            <DeclineReasonForm
              reason={reason}
              onReasonChange={setReason}
              busy={busy}
              onConfirm={() => { void onAnswer('cancelled', reason).then(ok => { if (ok) closeDecline(); }); }}
              onCancel={closeDecline}
            />
          )}

          {!(declining && viewing.status === 'pending') && (
            <ViewingActions
              status={viewing.status}
              past={isPastViewing(viewing.date, now)}
              busy={busy}
              onAnswer={status => { void onAnswer(status).then(ok => { if (ok) closeDecline(); }); }}
              onDecline={() => setDeclining(true)}
            />
          )}

          <p className="text-xs text-neutral-400 mt-2">
            {t('property:viewings.requested', 'Requested')} {formatRequestedAt(viewing.createdAt)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ViewingCard;
