import React, { memo } from 'react';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useIsSavedHome } from '@/src/features/saved';
import { useCardActions } from './card/useCardActions';
import PropertyCardBody from './card/PropertyCardBody';
import CardPlaceholder from './card/CardPlaceholder';

interface PropertyCardProps {
  property: Property;
  showToast?: (message: string, type: 'success' | 'error') => void;
  showCompareButton?: boolean;
  /** Pass true for cards visible above the fold so the browser prioritises their images */
  priority?: boolean;
  /**
   * Opt into the roomier treatment for grids that give a card real width —
   * a two-up layout rather than the usual three or four. Everything scales
   * from `.property-card--wide` in src/index.css; nothing here changes.
   */
  wide?: boolean;
}

/**
 * A listing card. This thin wrapper reads the app state and hands the memoised body only
 * plain values and stable handlers, so toggling one card's favourite does not re-render
 * every card on the page.
 */
const PropertyCard: React.FC<PropertyCardProps> = ({ property, showToast, showCompareButton, priority, wide }) => {
  const { state } = useAppContext();
  const isFavorited = useIsSavedHome(property?.id);
  const isInComparison = state.comparisonList.includes(property?.id || '');
  const actions = useCardActions(property, showToast);

  if (!property || !property.id || property.price === undefined) return <CardPlaceholder />;

  return (
    <PropertyCardBody
      property={property}
      isFavorited={isFavorited}
      isInComparison={isInComparison}
      showCompareButton={showCompareButton}
      priority={priority}
      wide={wide}
      actions={actions}
    />
  );
};

export default memo(PropertyCard);
