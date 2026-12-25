/**
 * HighlightedPropertiesContext - Single Source of Truth for Property Highlighting
 *
 * This context manages all highlighted/promoted property logic including:
 * - Priority-based sorting (Premium > Highlight > Featured > Standard)
 * - Hourly rotation within same tier (to give fair exposure)
 * - Agent recommendations for highlighted properties
 * - Map agent avatar targeting
 *
 * The rules are in domain/promotionPriority; the hour in useRotationHour.
 *
 * @module HighlightedPropertiesContext
 */

import React, { createContext, useContext, useMemo, useState, useCallback } from 'react';
import { Property } from '../../../../shared/types/models';
import {
  isPromotionActive,
  priorityScore,
  rankByPromotion,
  type HighlightedProperty,
  type PromotedTier,
} from '../../domain/promotionPriority';
import { nextFeaturedIndex, prevFeaturedIndex } from '../../domain/featuredRotation';
import { useRotationHour } from './useRotationHour';

export {
  PROMOTION_TIER_SCORES,
  URGENT_BONUS,
  PROMOTION_TIER_COLORS,
  AGENT_RECOMMENDATIONS,
} from '../../domain/promotionPriority';
export type { HighlightedProperty } from '../../domain/promotionPriority';

interface HighlightedPropertiesContextType {
  /** Sorted properties with highlighting applied. */
  sortedProperties: HighlightedProperty[];
  /** Currently featured property for map agent. */
  currentMapFeatured: HighlightedProperty | null;
  /** All highlighted properties (excluding standard). */
  highlightedProperties: HighlightedProperty[];
  getPropertiesByTier: (tier: PromotedTier) => HighlightedProperty[];
  /** Current rotation hour (0-23). */
  currentRotationHour: number;
  refreshRotation: () => void;
  getRecommendation: (propertyId: string) => string | null;
  /** Whether the property is actively promoted. */
  isPropertyPromoted: (property: Property) => boolean;
  getPriorityScore: (property: Property) => number;
  /** Navigate to next/prev featured property on map. */
  navigateToNextFeatured: () => void;
  navigateToPrevFeatured: () => void;
  currentFeaturedIndex: number;
}

const HighlightedPropertiesContext = createContext<HighlightedPropertiesContextType | null>(null);

export const HighlightedPropertiesProvider: React.FC<{
  children: React.ReactNode;
  properties: Property[];
}> = ({ children, properties }) => {
  const { currentRotationHour, refreshRotation } = useRotationHour();
  const [currentFeaturedIndex, setCurrentFeaturedIndex] = useState(0);

  const isPropertyPromoted = useCallback((property: Property): boolean => isPromotionActive(property), []);
  const getPriorityScore = useCallback((property: Property): number => priorityScore(property), []);

  const sortedProperties = useMemo(
    () => rankByPromotion(properties, currentRotationHour),
    [properties, currentRotationHour],
  );

  const highlightedProperties = useMemo(() => {
    return sortedProperties.filter(p => p.isCurrentlyFeatured);
  }, [sortedProperties]);

  // Current map featured property (cycles through highlighted)
  const currentMapFeatured = useMemo(() => {
    if (highlightedProperties.length === 0) return null;
    return highlightedProperties[currentFeaturedIndex % highlightedProperties.length];
  }, [highlightedProperties, currentFeaturedIndex]);

  const getPropertiesByTier = useCallback((tier: PromotedTier) => {
    return sortedProperties.filter(p => isPromotionActive(p) && p.promotionTier === tier);
  }, [sortedProperties]);

  const getRecommendation = useCallback((propertyId: string): string | null => {
    const property = sortedProperties.find(p => p.id === propertyId);
    return property?.agentRecommendation || null;
  }, [sortedProperties]);

  const navigateToNextFeatured = useCallback(() => {
    if (highlightedProperties.length === 0) return;
    setCurrentFeaturedIndex(prev => nextFeaturedIndex(prev, highlightedProperties.length));
  }, [highlightedProperties.length]);

  const navigateToPrevFeatured = useCallback(() => {
    if (highlightedProperties.length === 0) return;
    setCurrentFeaturedIndex(prev => prevFeaturedIndex(prev, highlightedProperties.length));
  }, [highlightedProperties.length]);

  const value = useMemo(() => ({
    sortedProperties,
    currentMapFeatured,
    highlightedProperties,
    getPropertiesByTier,
    currentRotationHour,
    refreshRotation,
    getRecommendation,
    isPropertyPromoted,
    getPriorityScore,
    navigateToNextFeatured,
    navigateToPrevFeatured,
    currentFeaturedIndex,
  }), [
    sortedProperties,
    currentMapFeatured,
    highlightedProperties,
    getPropertiesByTier,
    currentRotationHour,
    refreshRotation,
    getRecommendation,
    isPropertyPromoted,
    getPriorityScore,
    navigateToNextFeatured,
    navigateToPrevFeatured,
    currentFeaturedIndex,
  ]);

  return (
    <HighlightedPropertiesContext.Provider value={value}>
      {children}
    </HighlightedPropertiesContext.Provider>
  );
};

export const useHighlightedProperties = (): HighlightedPropertiesContextType => {
  const context = useContext(HighlightedPropertiesContext);
  if (!context) {
    throw new Error('useHighlightedProperties must be used within a HighlightedPropertiesProvider');
  }
  return context;
};

export default HighlightedPropertiesContext;
