import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';

/** The listing the inquiry is about: photo, title, reference, place and price. */
const PropertyInquiryPreview: React.FC<{ property: Property }> = ({ property }) => (
  <div className="flex gap-3 mb-6 p-3 bg-neutral-50 rounded-lg">
    {property.imageUrl ? (
    <img
      src={optimizeImageUrl(property.imageUrl, { width: 160, quality: 'auto', crop: 'fill' })}
      alt={property.title}
      loading="lazy"
      decoding="async"
      className="w-20 h-20 rounded-lg object-cover"
    />
    ) : (
    <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-neutral-100 via-neutral-200 to-neutral-300 flex items-center justify-center flex-shrink-0">
      <SoftIcon name="building" className="w-12 h-12" />
    </div>
    )}
    <div className="flex-1 min-w-0">
      <p className="font-semibold text-neutral-900 truncate">{property.title}</p>
      {property.propertyId && (
        <p className="text-xs font-mono text-neutral-400">ID: {property.propertyId}</p>
      )}
      <p className="text-sm text-neutral-500">{property.city}, {property.country}</p>
      <p className="text-lg font-bold text-primary mt-1">
        {property.currency || '€'}{property.price.toLocaleString()}
      </p>
    </div>
  </div>
);

export default PropertyInquiryPreview;
