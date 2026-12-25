import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { TrashIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AdminBusinessListing } from '../../../domain/adminBusinessListing';

interface Props {
  listing: AdminBusinessListing;
  handleDelete: (listing: AdminBusinessListing) => void;
}

/** One business in the admin table: logo and name, owner, category, place, type, views, delete. */
const BusinessListingRow: React.FC<Props> = ({ listing, handleDelete }) => {
  const { t } = useTranslation(['admin', 'businessDirectory']);
  return (
    <tr className="hover:bg-neutral-50 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          {listing.logoUrl ? (
            <img src={optimizeImageUrl(listing.logoUrl, { width: 64 }) || listing.logoUrl} alt="" className="w-8 h-8 rounded-lg object-cover" />
          ) : (
            <SoftIcon name="store" className="w-8 h-8 flex-shrink-0" />
          )}
          <div>
            <p className="font-medium text-neutral-900 truncate max-w-[200px]">{listing.name}</p>
            {listing.contactPhone && (
              <p className="text-xs text-neutral-400">{listing.contactPhone}</p>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <div>
          <p className="text-neutral-700">{listing.owner?.name || t('admin:ui.businessListingManager.unknown', 'Unknown')}</p>
          <p className="text-xs text-neutral-400">{listing.owner?.email || ''}</p>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs font-medium capitalize">
          {listing.category?.replace(/_/g, ' ')}
        </span>
      </td>
      <td className="px-4 py-3 text-neutral-600">
        {listing.city}{listing.country ? `, ${listing.country}` : ''}
      </td>
      <td className="px-4 py-3">
        <span className={`px-2 py-1 rounded-md text-xs font-medium ${
          listing.listingType === 'business'
            ? 'bg-blue-50 text-blue-600'
            : 'bg-violet-50 text-violet-600'
        }`}>
          {listing.listingType}
        </span>
      </td>
      <td className="px-4 py-3 text-neutral-600">{listing.views || 0}</td>
      <td className="px-4 py-3 text-right">
        <button
          onClick={() => handleDelete(listing)}
          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          title={t('admin:ui.businessListingManager.deleteListing', 'Delete listing')}
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </td>
    </tr>
  );
};

export default BusinessListingRow;
