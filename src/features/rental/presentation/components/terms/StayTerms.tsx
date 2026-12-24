import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { CANCELLATION_TERMS } from '../../../domain/rentalTerms';
import { IncludedTerm, TermItem } from './TermItem';

/** Daily-let terms: check-in/out times, cleaning fee and cancellation policy. */
export const StayTerms: React.FC<{ property: Property; currencySymbol: string }> = ({ property, currencySymbol }) => {
  const { t } = useTranslation(['rental']);
  const policy = property.cancellationPolicy;
  return (
    <>
      {property.checkInTime && (
        <TermItem icon="key" label={t('rental:details.checkInOut', 'Check-in / Check-out')}>
          {property.checkInTime}{property.checkOutTime ? ` / ${property.checkOutTime}` : ''}
        </TermItem>
      )}
      {property.cleaningFee != null && property.cleaningFee > 0 && (
        <TermItem icon="sparkles" label={t('rental:details.cleaningFee', 'Cleaning Fee')}>
          {currencySymbol}{new Intl.NumberFormat('de-DE').format(property.cleaningFee)}
        </TermItem>
      )}
      {policy && (
        <TermItem icon="warning" label={t('rental:details.cancellationPolicy', 'Cancellation Policy')} wide>
          {CANCELLATION_TERMS[policy] ? t(CANCELLATION_TERMS[policy].key, CANCELLATION_TERMS[policy].fallback) : policy}
        </TermItem>
      )}
    </>
  );
};

/** Daily-let extras: breakfast, towels and linen, parking. */
export const StayExtras: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['rental']);
  return (
    <>
      <IncludedTerm icon="kitchen" label={t('rental:details.breakfastIncluded', 'Breakfast')} included={property.breakfastIncluded} />
      <IncludedTerm icon="bath" label={t('rental:details.towelsIncluded', 'Towels & Linen')} included={property.towelsIncluded} />
      <IncludedTerm icon="car" label={t('rental:details.parkingIncluded', 'Parking')} included={property.parkingIncluded} />
    </>
  );
};
