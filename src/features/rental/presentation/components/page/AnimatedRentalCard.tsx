import React, { memo } from 'react';
import { PropertyCard } from '@/src/features/property-details';
import type { Property } from '@/src/shared/types/models';

// Animated property card — staggered fly-in entrance (matches buy page)
const AnimatedRentalCard = memo<{
    property: Property;
    index: number;
    onHover?: (id: string | null) => void;
    animateEntrance?: boolean;
}>(({ property, index, onHover, animateEntrance }) => {
    const entranceDelay = animateEntrance ? Math.min(index * 60, 1200) : 0;
    return (
        <div
            className={animateEntrance ? 'rental-card-entrance-fly' : undefined}
            style={animateEntrance ? { '--card-delay': `${entranceDelay}ms` } as React.CSSProperties : undefined}
            onMouseEnter={() => onHover?.(property.id)}
            onMouseLeave={() => onHover?.(null)}
        >
            <PropertyCard property={property} />
        </div>
    );
});

AnimatedRentalCard.displayName = 'AnimatedRentalCard';
export default AnimatedRentalCard;
