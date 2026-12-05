import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatViewingDay, isPastViewing, viewingNearness, type ViewingRequest } from '../../../domain/viewingRequest';

const Icon: React.FC<{ d: string }> = ({ d }) => (
  <svg className="w-4 h-4 text-neutral-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);
const CALENDAR = 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z';
const CLOCK = 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z';
const PERSON = 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z';
const MAIL = 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z';
const PHONE = 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z';

/** When the viewing is, and who asked: day (with how near it is), time, name, email and phone. */
const ViewingDetails: React.FC<{ viewing: ViewingRequest; now: Date }> = ({ viewing, now }) => {
  const { t } = useTranslation(['common', 'property']);
  const nearness = viewingNearness(viewing.date, now);
  const label = !nearness ? '' : {
    past: () => t('property:viewings.relative.past', 'Past'),
    today: () => t('common:today', 'Today'),
    tomorrow: () => t('common:tomorrow', 'Tomorrow'),
    inDays: () => t('property:viewings.relative.inDays', 'In {{count}} days', { count: nearness.kind === 'inDays' ? nearness.count : 0 }),
  }[nearness.kind]();
  const past = isPastViewing(viewing.date, now);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm mb-3">
      <div className="flex items-center gap-2">
        <Icon d={CALENDAR} />
        <span className="text-neutral-700 font-medium">{formatViewingDay(viewing.date)}</span>
        {label && (
          <span className={`text-xs px-1.5 py-0.5 rounded ${past ? 'bg-neutral-100 text-neutral-500' : 'bg-primary/10 text-primary font-medium'}`}>
            {label}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Icon d={CLOCK} />
        <span className="text-neutral-700">{viewing.timeSlot}</span>
      </div>
      <div className="flex items-center gap-2">
        <Icon d={PERSON} />
        <span className="text-neutral-700">{viewing.visitorName}</span>
      </div>
      <div className="flex items-center gap-2">
        <Icon d={MAIL} />
        <a href={`mailto:${viewing.visitorEmail}`} className="text-primary hover:underline truncate">{viewing.visitorEmail}</a>
      </div>
      {viewing.visitorPhone && (
        <div className="flex items-center gap-2">
          <Icon d={PHONE} />
          <a href={`tel:${viewing.visitorPhone}`} className="text-primary hover:underline">{viewing.visitorPhone}</a>
        </div>
      )}
    </div>
  );
};

export default ViewingDetails;
