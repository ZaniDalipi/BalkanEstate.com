import React from 'react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { CheckIcon } from '@/src/shared/icons';
import type { UserListing } from '../../../domain/pricingTypes';

interface Props {
  listings: UserListing[];
  selected: UserListing | null;
  onSelect: (listing: UserListing) => void;
}

/** The user's listings to choose one to promote. */
const ListingChoiceGrid: React.FC<Props> = ({ listings, selected, onSelect }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-64 overflow-y-auto">
    {listings.map((listing) => (
      <button
        key={listing.id}
        onClick={() => onSelect(listing)}
        className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
          selected?.id === listing.id
            ? 'border-primary bg-primary/5'
            : 'border-gray-200 hover:border-gray-300'
        }`}
      >
        <img
          src={optimizeImageUrl(listing.imageUrl, { width: 128 }) || listing.imageUrl}
          alt={listing.address}
          loading="lazy"
          decoding="async"
          className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-900 truncate">{listing.address}</p>
          <p className="text-sm text-primary font-bold">€{listing.price.toLocaleString()}</p>
        </div>
        {selected?.id === listing.id && (
          <CheckIcon className="w-5 h-5 text-primary flex-shrink-0" />
        )}
      </button>
    ))}
  </div>
);

export default ListingChoiceGrid;
