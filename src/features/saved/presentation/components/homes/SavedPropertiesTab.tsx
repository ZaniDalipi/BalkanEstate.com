import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/types';
import { HeartIcon } from '@/constants';
import { PropertyCard, PropertyCardSkeleton } from '@/src/features/property-details';
import type { GroupedHomes } from '../../../domain/groupHomes';
import SavedEmptyState from './SavedEmptyState';

interface Props {
  groupedHomes: GroupedHomes;
  isLoading: boolean;
  /** Shown under the empty state as a start. */
  exampleProperties: Property[];
  showToast: (message: string, type: 'success' | 'error') => void;
}

const GRID = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6';

/** Saved homes by country and city; skeletons while loading; an empty state with popular homes. */
const SavedPropertiesTab: React.FC<Props> = ({ groupedHomes, isLoading, exampleProperties, showToast }) => {
  const { t } = useTranslation('property');
  const card = (property: Property) => (
    <PropertyCard key={property.id} property={property} showCompareButton={true} showToast={showToast} />
  );

  if (isLoading) {
    return (
      <div className={GRID}>
        {Array.from({ length: 3 }).map((_, index) => <PropertyCardSkeleton key={index} />)}
      </div>
    );
  }

  if (Object.keys(groupedHomes).length === 0) {
    return (
      <>
        <SavedEmptyState
          icon={<HeartIcon className="w-10 h-10 text-pink-400" />}
          tint="from-pink-100 to-rose-100"
          spheres={{ large: 'pink', small: 'blue', largeOnRight: true }}
          title={t('property:saved.noSaved')}
          text={t('property:saved.clickHeart')}
        />
        <div className="mt-8">
          <h2 className="text-xl font-bold text-neutral-800 mb-4 text-center">{t('property:saved.popularProperties')}</h2>
          <div className={GRID}>{exampleProperties.map(card)}</div>
        </div>
      </>
    );
  }

  return (
    <div className="space-y-8">
      {Object.entries(groupedHomes).map(([country, cities]) => (
        <div key={country}>
          <h2 className="text-2xl font-bold text-neutral-800 mb-4 pb-2 border-b-2 border-primary">{country}</h2>
          <div className="space-y-6">
            {Object.entries(cities).map(([city, cityProperties]) => (
              <div key={city}>
                <h3 className="text-lg font-semibold text-neutral-700 mb-3">{city}</h3>
                <div className={GRID}>{cityProperties.map(card)}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default SavedPropertiesTab;
