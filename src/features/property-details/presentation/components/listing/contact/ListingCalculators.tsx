import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { ListingFinancing } from '@/src/features/financing';
import { RentVsBuyCalculator } from '@/src/features/calculators';
import { RentAffordabilityCalculator, MoveInCostBreakdown } from '@/src/features/rental';

/** A rental's affordability and move-in costs, or a sale's financing and rent-vs-buy. */
export const ListingCalculators: React.FC<{ property: Property }> = ({ property }) => {
  const isRental = property.listingType === 'rent';
  return (
    <div data-section="calculators" className="scroll-mt-24 space-y-3 lg:space-y-4">
      {isRental ? (
        <>
          {/* Rent Affordability Calculator */}
          <RentAffordabilityCalculator property={property} />

          {/* Move-in Cost Breakdown */}
          <MoveInCostBreakdown property={property} />
        </>
      ) : (
        <>
          {/* Home financing calculator (EUR) */}
          <ListingFinancing listing={property} />

          {/* Rent vs Buy Calculator */}
          <RentVsBuyCalculator propertyPrice={property.price} country={property.country} />
        </>
      )}
    </div>
  );
};
