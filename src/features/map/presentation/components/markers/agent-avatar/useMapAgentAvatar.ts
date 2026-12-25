import { useState, useEffect, useCallback } from 'react';
import { useMap } from 'react-leaflet';
import { useHighlightedProperties } from '../../../context/HighlightedPropertiesContext';
import { nextFeaturedIndex, prevFeaturedIndex } from '../../../../domain/featuredRotation';
import { tierConfigFor } from './tierConfig';

/** The helper's state: the panel, the hint, hovering, flying to a listing and moving through them. */
export function useMapAgentAvatar(onPropertySelect: (propertyId: string) => void) {
  const map = useMap();
  const {
    currentMapFeatured,
    highlightedProperties,
    navigateToNextFeatured,
    navigateToPrevFeatured,
    currentFeaturedIndex,
  } = useHighlightedProperties();

  const [isExpanded, setIsExpanded] = useState(false);
  const [showPanel, setShowPanel] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showHint, setShowHint] = useState(true); // Show initial hint message

  // Fly map to property location
  const flyToProperty = useCallback((property: typeof currentMapFeatured) => {
    if (property && property.lat && property.lng) {
      setIsAnimating(true);
      map.flyTo([property.lat, property.lng], 15, {
        duration: 1.2,
        easeLinearity: 0.25,
      });
      setTimeout(() => setIsAnimating(false), 1200);
    }
  }, [map]);

  // Navigate to next property and fly to it
  const handleNext = useCallback(() => {
    navigateToNextFeatured();
    // Get the next property (after state update)
    const nextIndex = nextFeaturedIndex(currentFeaturedIndex, highlightedProperties.length);
    const nextProperty = highlightedProperties[nextIndex];
    if (nextProperty) {
      flyToProperty(nextProperty);
    }
  }, [navigateToNextFeatured, currentFeaturedIndex, highlightedProperties, flyToProperty]);

  // Navigate to previous property and fly to it
  const handlePrev = useCallback(() => {
    navigateToPrevFeatured();
    // Get the previous property (after state update)
    const prevIndex = prevFeaturedIndex(currentFeaturedIndex, highlightedProperties.length);
    const prevProperty = highlightedProperties[prevIndex];
    if (prevProperty) {
      flyToProperty(prevProperty);
    }
  }, [navigateToPrevFeatured, currentFeaturedIndex, highlightedProperties, flyToProperty]);

  // View property details
  const handleViewProperty = useCallback(() => {
    if (currentMapFeatured) {
      flyToProperty(currentMapFeatured);
      onPropertySelect(currentMapFeatured.id);
    }
  }, [currentMapFeatured, flyToProperty, onPropertySelect]);

  // Toggle panel and fly to property only when user clicks the button
  const handleTogglePanel = useCallback(() => {
    const newShowPanel = !showPanel;
    setShowPanel(newShowPanel);
    setShowHint(false); // Hide hint when panel is interacted with

    // Only fly to property when opening the panel (user clicked)
    if (newShowPanel && currentMapFeatured) {
      flyToProperty(currentMapFeatured);
    }
  }, [showPanel, currentMapFeatured, flyToProperty]);

  // Auto-hide hint after 5 seconds
  useEffect(() => {
    if (showHint && highlightedProperties.length > 0) {
      const timer = setTimeout(() => setShowHint(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [showHint, highlightedProperties.length]);

  return {
    currentMapFeatured, highlightedProperties, currentFeaturedIndex,
    tierConfig: tierConfigFor(currentMapFeatured?.promotionTier),
    isExpanded, setIsExpanded, showPanel, setShowPanel, isAnimating, showHint,
    handleNext, handlePrev, handleViewProperty, handleTogglePanel,
  };
}
