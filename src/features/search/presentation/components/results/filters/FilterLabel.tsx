import React from 'react';
import { SoftIcon, ListingTypePicture, type SoftIconName } from '@/src/shared/illustrations';

/** A filter's icon: a 3D icon, or `listingType` for the Rent / Buy pictures the sidebar shows. */
export type FilterIcon = SoftIconName | 'listingType';

/** A filter's heading, with its icon in front. */
const FilterLabel: React.FC<{ icon?: FilterIcon; className?: string; children: React.ReactNode }> = ({ icon, className, children }) => (
  <label className={`flex items-center gap-1.5 text-xs font-medium text-neutral-700 ${className ?? 'mb-1'}`}>
    {icon === 'listingType' ? (
      <span className="flex -space-x-1.5 flex-shrink-0">
        <ListingTypePicture type="rent" className="w-5 h-5" />
        <ListingTypePicture type="sale" className="w-5 h-5" />
      </span>
    ) : icon && <SoftIcon name={icon} className="w-5 h-5 flex-shrink-0" />}
    {children}
  </label>
);

export default FilterLabel;
