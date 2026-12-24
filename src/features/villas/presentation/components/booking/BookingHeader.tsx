import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';

interface Props { titleId: string; title: string; isForRent: boolean; onClose: () => void }

/** Minimal frosted header with a hairline separator. */
const BookingHeader: React.FC<Props> = ({ titleId, title, isForRent, onClose }) => {
  const { t } = useTranslation(['villas', 'common']);
  return (
    <div className="px-6 pt-5 pb-4 flex items-start justify-between sticky top-0 z-10 border-b border-black/[0.06]"
         style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
      <div className="min-w-0">
        <h2 id={titleId} className="text-[19px] font-semibold text-neutral-900 tracking-[-0.02em] flex items-center gap-1.5">
          <span className="text-[var(--color-villa-gold-calm)] text-[12px]" aria-hidden="true">✦</span>
          {isForRent ? t('villas:booking.title', 'Request to Book') : t('villas:booking.enquireTitle', 'Request Details')}
        </h2>
        <p className="text-[13px] text-neutral-400 line-clamp-1 mt-0.5">{title}</p>
      </div>
      <button
        onClick={onClose}
        className="flex items-center justify-center w-8 h-8 rounded-full text-neutral-500 hover:text-neutral-800 flex-shrink-0 -mr-1 transition-colors"
        style={{ background: 'rgba(120,120,128,0.12)' }}
        aria-label={t('common:close', 'Close')}
      >
        <XMarkIcon className="w-5 h-5" />
      </button>
    </div>
  );
};

export default BookingHeader;
