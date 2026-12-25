import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { usePropertyFacts } from './property-info/usePropertyFacts';
import { SummaryCard } from './property-info/SummaryCard';
import { AboutSection } from './property-info/AboutSection';
import { DetailsCard } from './property-info/DetailsCard';
import { AmenitiesCard } from './property-info/AmenitiesCard';
import { VisitAvailabilityCard } from './property-info/VisitAvailabilityCard';

interface PropertyInfoProps {
  property: Property;
  onOpenFloorPlan: () => void;
}

/**
 * The listing's info column: the summary (price, address, type, headline
 * stats), the description, the details, the amenities and distances, and
 * when the seller takes visits. What a listing is described by comes from
 * its type's profile (see `usePropertyFacts`), so no type shows a zero for
 * a question it was never asked.
 */
export const PropertyInfo: React.FC<PropertyInfoProps> = ({ property, onOpenFloorPlan }) => {
  const { headlineStats, detailAttributes, construction, floorPlans } = usePropertyFacts(property);

  return (
    <div className="space-y-6">
      <SummaryCard property={property} headlineStats={headlineStats} />
      <AboutSection description={property.description} />
      <DetailsCard
        property={property}
        detailAttributes={detailAttributes}
        construction={construction}
        floorPlans={floorPlans}
        onOpenFloorPlan={onOpenFloorPlan}
      />
      <AmenitiesCard property={property} />
      {property.visitAvailability && property.visitAvailability.enabled && (
        <VisitAvailabilityCard visits={property.visitAvailability} />
      )}
    </div>
  );
};
