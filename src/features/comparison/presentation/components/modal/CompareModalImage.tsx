import React, { useEffect, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import { BuildingOfficeIcon } from '@/src/shared/icons';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';

/** A compared home's photo (or a placeholder), title and place. */
const CompareModalImage: React.FC<{ property: Property }> = ({ property }) => {
    const [error, setError] = useState(!property.imageUrl);
    useEffect(() => { setError(!property.imageUrl); }, [property.imageUrl]);

    return (
        <>
            {error || !property.imageUrl ? (
                <div className="w-full h-28 bg-gradient-to-br from-neutral-200 to-neutral-300 flex items-center justify-center rounded-xl">
                    <BuildingOfficeIcon className="w-10 h-10 text-neutral-400" />
                </div>
            ) : (
                <img
                    src={optimizeImageUrl(property.imageUrl, { width: 384, quality: 'auto', crop: 'fill' })}
                    alt={property.title || property.address}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-28 object-cover rounded-xl"
                    onError={() => setError(true)}
                />
            )}
            {property.title && (
                <p className="font-bold text-sm mt-2 truncate text-neutral-900">{property.title}</p>
            )}
            <p className={`text-xs mt-0.5 truncate ${property.title ? 'text-neutral-500' : 'font-semibold text-neutral-700'}`}>
                {property.city}, {property.country}
            </p>
        </>
    );
};

export default CompareModalImage;
