import React from 'react';
import { RoomsTour, TourLink } from '@/src/features/virtual-tour';
import { getFloorPlans } from '@/shared/utils/floorplans';
import { externalHref } from '@/src/shared/utils/externalUrl';
import type { Property } from '@/types';

interface ListingTourProps {
  property: Pick<Property, 'tourRooms' | 'virtualTour360Url' | 'hasVirtualTour360' | 'floorplans' | 'floorplanUrl' | 'title' | 'address'>;
  /** The full listing is still on its way: a list row only knows that there is a tour. */
  loading: boolean;
}

/** The listing's 360° tour: its own rooms to walk through, the link to a tour elsewhere, or both. */
export const ListingTour: React.FC<ListingTourProps> = ({ property, loading }) => {
  const link = externalHref(property.virtualTour360Url);
  const waiting = loading && !property.tourRooms && !!property.hasVirtualTour360 && !link;
  const own = !!property.tourRooms?.length;
  if (!own && !waiting && !link) return null;
  return (
    <div id="listing-tour" className="mx-4 scroll-mt-24 space-y-3 lg:mx-0">
      {(own || waiting) && <RoomsTour rooms={property.tourRooms} plans={getFloorPlans(property)} title={property.title || property.address} />}
      {link && <TourLink href={link} second={own} />}
    </div>
  );
};
