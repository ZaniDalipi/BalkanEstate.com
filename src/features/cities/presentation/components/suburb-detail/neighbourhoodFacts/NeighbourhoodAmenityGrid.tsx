import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { AmenityCategory, NeighbourhoodFacts } from '@/src/shared/types/suburb.types';
import { visibleAmenities } from '../../../../domain/neighbourhoodFacts';

const ICON: Record<AmenityCategory, SoftIconName> = {
  education: 'gradCap',
  healthcare: 'heart',
  groceries: 'store',
  dining: 'wine',
  parks: 'tree',
  transit: 'ticket',
  beaches: 'sea',
};

/** How many schools, shops, stops… OpenStreetMap has inside the neighbourhood. */
const NeighbourhoodAmenityGrid: React.FC<{ amenities: NeighbourhoodFacts['amenities'] }> = ({ amenities }) => {
  const { t } = useTranslation();
  const label: Record<AmenityCategory, string> = {
    education: t('exploreCities:ui.neighbourhoodFacts.education', 'Schools'),
    healthcare: t('exploreCities:ui.neighbourhoodFacts.healthcare', 'Health'),
    groceries: t('exploreCities:ui.neighbourhoodFacts.groceries', 'Groceries'),
    dining: t('exploreCities:ui.neighbourhoodFacts.dining', 'Cafés & dining'),
    parks: t('exploreCities:ui.neighbourhoodFacts.parks', 'Parks'),
    transit: t('exploreCities:ui.neighbourhoodFacts.transit', 'Transit stops'),
    beaches: t('exploreCities:ui.neighbourhoodFacts.beaches', 'Beaches'),
  };
  const tiles = visibleAmenities(amenities);

  if (tiles.length === 0) {
    return (
      <p className="text-[11px] text-neutral-400">
        {t('exploreCities:ui.neighbourhoodFacts.amenitiesUnavailable', 'Nearby places are not available right now.')}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-3 gap-2">
      {tiles.map(([key, count]) => (
        <li key={key} className="bg-neutral-50 rounded-lg p-2 flex flex-col items-center text-center">
          <SoftIcon name={ICON[key]} className="w-5 h-5" />
          <span className="text-sm font-bold text-neutral-900 leading-tight">{count}</span>
          <span className="text-[9px] text-neutral-500 leading-tight">{label[key]}</span>
        </li>
      ))}
    </ul>
  );
};

export default NeighbourhoodAmenityGrid;
