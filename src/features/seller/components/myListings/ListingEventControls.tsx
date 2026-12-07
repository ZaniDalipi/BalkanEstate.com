import React from 'react';
import type { Property } from '@/types';
import ManageOpenHouses from '@/src/features/open-houses/components/ManageOpenHouses';
import ManageAuction from '@/src/features/auctions/components/ManageAuction';
import { showsListingEventControls } from '../../utils/listingEventControls';

/**
 * Under a live listing in My Listings: plan open houses and, for a home for
 * sale, announce its auction — both optional and collapsed until opened.
 */
const ListingEventControls: React.FC<{ property: Property }> = ({ property }) => {
  const shows = showsListingEventControls(property);
  if (!shows.openHouse && !shows.auction) return null;
  return (
    <div className="mt-3">
      {shows.openHouse && <ManageOpenHouses propertyId={property.id} />}
      {shows.auction && <ManageAuction propertyId={property.id} auction={property.auction} />}
    </div>
  );
};

export default ListingEventControls;
