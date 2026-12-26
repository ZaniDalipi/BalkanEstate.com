import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import type { MyViewing, ViewingStatus } from '../api/viewingsApi';

const STATUS: Record<ViewingStatus, { key: string; label: string; look: string }> = {
  pending: { key: 'pending', label: 'Pending', look: 'bg-amber-50 text-amber-800' },
  confirmed: { key: 'approved', label: 'Approved', look: 'bg-green-50 text-green-800' },
  cancelled: { key: 'declined', label: 'Declined', look: 'bg-red-50 text-red-800' },
  completed: { key: 'completed', label: 'Completed', look: 'bg-blue-50 text-blue-800' },
};

const PHOTO = 'h-36 w-full flex-shrink-0 rounded-xl sm:h-24 sm:w-28';

const MyViewingCard: React.FC<{ viewing: MyViewing }> = ({ viewing }) => {
  const { t, i18n } = useTranslation(['property']);
  const [photoFailed, setPhotoFailed] = useState(false);
  const { property, status } = viewing;
  // The day is stored as midnight UTC, so it is read as UTC too.
  const day = new Intl.DateTimeFormat(toIntlLocale(i18n.language), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(viewing.date));
  const place = [property?.address, property?.city, property?.country].filter(Boolean).join(', ');
  const title = property ? property.title || place : t('property:viewings.mine.gone', 'This home is no longer listed');

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row sm:p-5">
      {property?.imageUrl && !photoFailed ? (
        <img src={optimizeImageUrl(property.imageUrl, { width: 320 })} alt="" loading="lazy" onError={() => setPhotoFailed(true)} className={`${PHOTO} object-cover`} />
      ) : (
        <div className={`${PHOTO} flex items-center justify-center bg-neutral-100`}><SoftIcon name="building" className="h-12 w-12" /></div>
      )}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {property ? (
            <button type="button" onClick={() => navigate(paths.property(property._id))} className="min-h-[44px] min-w-0 text-left font-semibold text-neutral-800 hover:text-primary">{title}</button>
          ) : <p className="font-semibold text-neutral-500">{title}</p>}
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[status].look}`}>
            {t(`property:viewings.status.${STATUS[status].key}`, STATUS[status].label)}
          </span>
        </div>
        {property?.title && place && <p className="text-sm text-neutral-500">{place}</p>}
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-neutral-700">
          <span className="inline-flex items-center gap-1.5"><SoftIcon name="calendar" className="h-5 w-5" />{day}</span>
          <span className="inline-flex items-center gap-1.5"><SoftIcon name="clock" className="h-5 w-5" />{viewing.timeSlot}</span>
        </p>
        {viewing.sellerName && <p className="text-sm text-neutral-600">{t('property:viewings.mine.owner', { name: viewing.sellerName, defaultValue: 'Owner: {{name}}' })}</p>}
        {status === 'pending' && <p className="text-sm text-amber-800">{t('property:viewings.mine.waiting', 'Waiting for the owner’s answer')}</p>}
        {status === 'cancelled' && viewing.cancelReason && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800"><strong>{t('property:viewings.reason', 'Reason:')}</strong> {viewing.cancelReason}</p>
        )}
      </div>
    </li>
  );
};

export default MyViewingCard;
