import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { answeredFeatures, knownDistances } from '../../../../domain/listingFacts';
import { DistanceTile, FeatureTile } from './FactTiles';

/** "Amenities & features": the amenity tags, the yes/no features and the distances; nothing when none is known. */
export const AmenitiesCard: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property', 'agents']);
  const amenities = property.amenities && property.amenities.length > 0 ? property.amenities : [];
  const features = answeredFeatures(property);
  const distances = knownDistances(property);
  if (amenities.length === 0 && features.length === 0 && distances.length === 0) return null;

  return (
    <div className="relative bg-white/70 backdrop-blur-md p-6 sm:p-8 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/60 overflow-hidden">
      <div className="absolute inset-0 bg-blue-50/30 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />

      <div className="relative flex items-center gap-3 mb-5">
        <h3 className="text-lg sm:text-xl font-bold text-neutral-900">
          {t('details.amenitiesFeatures')}
        </h3>
      </div>

      {amenities.length > 0 && (
        <div className="relative mb-6">
          <h4 className="text-md font-semibold text-neutral-700 mb-3">{t('details.propertyAmenities')}</h4>
          <div className="flex flex-wrap gap-2">
            {amenities.map((amenity, index) => (
              <span
                key={index}
                className="inline-flex items-center px-4 py-2 bg-primary-light text-primary-dark font-semibold rounded-full text-sm border border-primary/20 hover:bg-primary/20 hover:shadow-md transition-all duration-200 cursor-default"
              >
                {amenity.startsWith('#') ? amenity : `#${amenity}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {features.length > 0 && (
        <div className="relative mb-6">
          <h4 className="text-md font-semibold text-neutral-700 mb-3">{t('details.propertyFeatures')}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {features.map(f => <FeatureTile key={f.field} fact={f} available={f.available} />)}
          </div>
        </div>
      )}

      {distances.length > 0 && (
        <div className="relative">
          <h4 className="text-md font-semibold text-neutral-700 mb-3">
            {t('details.distanceInfo')}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {distances.map(d => <DistanceTile key={d.field} fact={d} km={d.km} />)}
          </div>
        </div>
      )}
    </div>
  );
};
