import React from 'react';
import { useTranslation } from 'react-i18next';
import { TourLink } from '@/src/features/virtual-tour';
import type { PublicUnit } from '../../../../types';

interface TourButtonProps {
  unit: Pick<PublicUnit, 'virtualTourUrl' | 'tourSource'>;
  /** The apartment has 360° rooms here too. */
  second?: boolean;
}

/** The link to an apartment's 360° tour on another site; the server only sends plain http(s) links. */
export const TourButton: React.FC<TourButtonProps> = ({ unit, second }) => {
  const { t } = useTranslation('developments');
  if (!unit.virtualTourUrl) return null;
  return (
    <div>
      <TourLink href={unit.virtualTourUrl} second={second} />
      {unit.tourSource === 'listing' && (
        <p className="mt-1.5 text-center text-xs text-slate-500">{t('explorer.tour.fromListing', 'From this apartment’s listing.')}</p>
      )}
    </div>
  );
};
