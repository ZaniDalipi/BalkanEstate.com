import React, { memo } from 'react';
import type { Property } from '@/src/shared/types/models';
import { PropertyCard } from '@/src/features/property-details';

/** A result card, flying in when asked; memoized so parent state changes don't re-render it. */
const AnimatedPropertyCard = memo<{
  property: Property;
  index: number;
  onHover?: (id: string | null) => void;
  animateEntrance?: boolean;
}>(({ property, index, onHover, animateEntrance }) => {
  // Stagger delay: cap total cascade at 1.2s, each card 60ms apart
  const entranceDelay = animateEntrance ? Math.min(index * 60, 1200) : 0;
  return (
    <div
      className={animateEntrance ? 'card-entrance-fly' : 'property-card-container'}
      style={animateEntrance ? { '--card-delay': `${entranceDelay}ms` } as React.CSSProperties : undefined}
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <PropertyCard property={property} />
    </div>
  );
});
AnimatedPropertyCard.displayName = 'AnimatedPropertyCard';

export default AnimatedPropertyCard;
