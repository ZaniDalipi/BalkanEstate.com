/** What a marker shows: its size by zoom, colour by type, price label and promoted pulse. */

import { CLOSED_MARKER_COLOR, closedMarkerLabel, isClosedListing } from '@/src/shared/map/closedListing';
import { ALL_PROPERTY_TYPES, colorForType } from '@/shared/property/typeAttributes';
import type { Property } from '@/src/shared/types/models';
import { formatMarkerPrice as formatShortPrice } from '@/shared/map/formatMarkerPrice';

export const ZOOM_THRESHOLD = 12;

/**
 * Calculate marker scale factor based on zoom level
 * Markers maintain good visibility at all zoom levels
 */
export const getMarkerScaleForZoom = (zoom: number): number => {
  // Keep markers visible at all zoom levels
  // Slightly larger when zoomed in for better visibility
  if (zoom >= 16) return 1.1;     // 110% at zoom 16+ (street level)
  if (zoom >= 14) return 1.0;     // 100% at zoom 14-15
  if (zoom >= 12) return 0.95;    // 95% at zoom 12-13
  if (zoom >= 10) return 0.9;     // 90% at zoom 10-11
  if (zoom >= 8) return 0.85;     // 85% at zoom 8-9
  return 0.8;                      // 80% at zoom 7 and below
};

// Colours come from the type table, so a pin, a card and a badge cannot show
// one listing in three different colours.
export const PROPERTY_TYPE_COLORS = Object.fromEntries(
  ALL_PROPERTY_TYPES.map((type) => [type, colorForType(type)]),
) as Record<NonNullable<Property['propertyType']> | 'other', string>;


/**
 * Format price for marker display (short format)
 * Adds rental period suffix for rental properties
 */
export const formatMarkerPrice = (property: Property): string => {
  let formatted = formatShortPrice(property);
  if (formatted === 'Negotiable') {
    return formatted;
  }

  // Add rental period suffix
  if ((property.listingType || 'sale') === 'rent') {
    const suffix = property.rentPeriod === 'weekly' ? '/wk' : property.rentPeriod === 'daily' ? '/d' : '/mo';
    formatted += suffix;
  }

  return formatted;
};

/**
 * Get marker width based on price text length
 */
export const getMarkerWidthForPrice = (price: string): number => {
  // Base padding on each side (left + right)
  const horizontalPadding = 20;
  // Approximate width per character (using Inter font at 11px)
  const charWidth = 7;
  // Calculate width based on text length + padding
  return Math.max(44, (price.length * charWidth) + horizontalPadding);
};

/**
 * Get animation class for promoted property markers (inner element)
 * Urgent badges take priority for the red pulsing effect
 */
export const getPromotedMarkerInnerClass = (property: Property): string => {
  // Urgent badge takes priority - shows red pulsing regardless of promotion status
  if (property.hasUrgentBadge) {
    return 'promoted-marker-inner-urgent';
  }

  const isActivelyPromoted = property.isPromoted &&
    property.promotionEndDate &&
    property.promotionEndDate > Date.now();

  if (!isActivelyPromoted) return '';

  switch (property.promotionTier) {
    case 'premium': return 'promoted-marker-inner-premium';
    case 'highlight': return 'promoted-marker-inner-highlight';
    case 'featured': return 'promoted-marker-inner-featured';
    default: return 'promoted-marker-inner-standard';
  }
};

/** Sold and let homes get a muted pill marked "Sold" / "Rented" (see closedListing). */
export const pinColorFor = (property: Property): string =>
  isClosedListing(property)
    ? CLOSED_MARKER_COLOR
    : PROPERTY_TYPE_COLORS[property.propertyType] || PROPERTY_TYPE_COLORS.other;
export const markerPriceLabel = (property: Property): string => closedMarkerLabel(property, formatMarkerPrice(property));

/**
 * Helper function to lighten a hex color
 */
export const lightenColor = (hex: string, percent: number): string => {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, (num >> 16) + amt);
  const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
  const B = Math.min(255, (num & 0x0000FF) + amt);
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
};
