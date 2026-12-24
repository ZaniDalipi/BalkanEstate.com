import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { StarIcon } from '@/src/shared/icons';

const PILL = 'flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full shadow-md hover:shadow-lg transition-all';

interface OwnerActionsProps {
  property: Property;
  localStatus: string | undefined;
  onPromote: () => void;
  onMarkRented: () => void;
  onMarkAvailable: () => void;
}

/** The owner's header buttons: promote (or extend), and a rental's rented/available switch. */
const OwnerActions: React.FC<OwnerActionsProps> = ({ property, localStatus, onPromote, onMarkRented, onMarkAvailable }) => {
  const { t } = useTranslation(['property', 'rental']);
  const promoteLabel = property.isPromoted ? t('property:actions.extendPromotion', 'Extend') : t('property:actions.promote', 'Promote');

  return (
    <>
      {property.status !== 'sold' && (
        <button
          onClick={onPromote}
          className={`${PILL} text-white ${
            property.isPromoted
              ? 'bg-primary hover:bg-primary-dark'
              : 'bg-primary hover:bg-primary-dark'
          }`}
          aria-label={promoteLabel}
        >
          <StarIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline">{promoteLabel}</span>
        </button>
      )}

      {property.listingType === 'rent' && localStatus !== 'sold' && (
        localStatus === 'rented' ? (
          <button onClick={onMarkAvailable} className={`${PILL} bg-primary hover:bg-primary-dark text-white`}>
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span className="hidden sm:inline">{t('rental:status.markAsAvailable')}</span>
          </button>
        ) : (
          <button onClick={onMarkRented} className={`${PILL} bg-primary hover:bg-primary-dark text-white`}>
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="hidden sm:inline">{t('rental:status.markAsRented')}</span>
          </button>
        )
      )}
    </>
  );
};

export default OwnerActions;
