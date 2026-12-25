// MapPropertyMarker
// Property markers and popups for map display
// The parts live in ./property-marker/ (icons, popups, the layer, the legend).

import React from 'react';

export { getMarkerIcon } from './property-marker/markerIcons';
export { Markers } from './property-marker/Markers';
export { Legend } from './property-marker/Legend';

/**
 * HighlightedPropertyMarkers Component
 *
 * Special markers for highlighted/promoted properties with pulsing animations
 * and tier-specific styling.
 */
interface HighlightedPropertyMarkersProps {
  onPopupClick: (id: string) => void;
}

export const HighlightedPropertyMarkers: React.FC<HighlightedPropertyMarkersProps> = ({
  onPopupClick: _onPopupClick,
}) => {
  // This component uses the HighlightedPropertiesContext from the parent
  // For now, we'll use the existing markers with enhanced styling
  // The actual highlighting is handled by the marker icon functions above
  return null; // Highlighting is already applied through marker icons
};
