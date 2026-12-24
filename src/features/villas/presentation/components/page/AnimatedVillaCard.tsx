import React, { memo } from 'react';
import type { Property } from '@/src/shared/types/models';
import LuxuryVillaCard from '../LuxuryVillaCard';

/* ── Animated luxury card with staggered entrance ── */
const AnimatedVillaCard = memo<{
    property: Property;
    index: number;
    onHover?: (id: string | null) => void;
    animateEntrance?: boolean;
}>(({ property, index, onHover, animateEntrance }) => {
    const delay = animateEntrance ? Math.min(index * 70, 1400) : 0;
    return (
        <div
            className={animateEntrance ? 'villa-card-fly' : undefined}
            style={animateEntrance ? { '--card-delay': `${delay}ms` } as React.CSSProperties : undefined}
            onMouseEnter={() => onHover?.(property.id)}
            onMouseLeave={() => onHover?.(null)}
        >
            <LuxuryVillaCard property={property} priority={index < 4} />
        </div>
    );
});

AnimatedVillaCard.displayName = 'AnimatedVillaCard';
export default AnimatedVillaCard;
