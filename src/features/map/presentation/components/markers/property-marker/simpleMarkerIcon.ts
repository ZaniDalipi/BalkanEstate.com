import L from 'leaflet';
import type { Property } from '@/src/shared/types/models';
import { getVillaMarkerPalette, buildLuxuryVillaMarkerHTML } from '@/shared/map/villaMarker';
import { getMarkerScaleForZoom, getMarkerWidthForPrice, getPromotedMarkerInnerClass, pinColorFor, markerPriceLabel, lightenColor } from './markerAppearance';

// Luxury villa marker builder is shared with the Google marker
// (src/features/map/components/useGoogleMap.ts) via @/shared/map/villaMarker.

/**
 * Create simple circular marker for zoomed out view
 * Supports night mode with neon glow effects
 * Scales based on zoom level to avoid clutter when zoomed out
 */
export const createSimpleMarkerIcon = (property: Property, isHovered: boolean = false, isNightMode: boolean = false, zoom: number = 12) => {
  const price = markerPriceLabel(property);
  const color = pinColorFor(property);
  const zoomScale = getMarkerScaleForZoom(zoom);

  // Check if property is actively promoted
  const isActivelyPromoted = property.isPromoted &&
    property.promotionEndDate &&
    property.promotionEndDate > Date.now();

  // Get ring color based on urgent badge, promotion tier, or property type
  // Urgent = Red, Premium = Gold (1st), Highlight = Light Blue (2nd), Featured = Dark Purple (3rd)
  let ringColor = 'none';
  let ringWidth = 2;

  // Urgent badge takes priority - red ring
  if (property.hasUrgentBadge) {
    ringColor = '#EF4444'; // Red for urgent properties
    ringWidth = isHovered ? 4 : 3;
  } else if (isActivelyPromoted) {
    if (property.promotionTier === 'premium') {
      ringColor = '#FFB800'; // Rich Gold for Premium Premiere (TOP tier)
    } else if (property.promotionTier === 'highlight') {
      ringColor = '#0EA5E9'; // Light Blue/Sky for Highlight (2nd tier)
    } else if (property.promotionTier === 'featured') {
      ringColor = '#7C3AED'; // Dark Purple/Violet for Featured (3rd tier)
    } else {
      ringColor = '#9ca3af'; // gray-400 for standard
    }
    ringWidth = isHovered ? 4 : 3;
  } else if (isHovered) {
    ringColor = color; // Use property type color on hover
    ringWidth = 4;
  }

  // Night mode: Promoted properties and urgent badges get glow effect
  const shouldGlow = isNightMode && (isActivelyPromoted || property.hasUrgentBadge);
  // Use red glow for urgent badges, cyan for promoted
  const nightModeGlow = property.hasUrgentBadge
    ? 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.8)) drop-shadow(0 0 16px rgba(220, 38, 38, 0.5)) drop-shadow(0 0 24px rgba(185, 28, 28, 0.3))'
    : 'drop-shadow(0 0 8px rgba(0, 255, 255, 0.8)) drop-shadow(0 0 16px rgba(0, 200, 255, 0.5)) drop-shadow(0 0 24px rgba(0, 150, 255, 0.3))';
  const baseFilter = shouldGlow
    ? nightModeGlow
    : 'drop-shadow(0 2px 6px rgba(0,0,0,0.3))';

  // In night mode, use brighter colors but no special stroke for non-promoted
  const markerColor = isNightMode ? lightenColor(color, 20) : color;
  const strokeColorFinal = ringColor !== 'none' ? ringColor : '#FFFFFF';

  const promotedInnerClass = getPromotedMarkerInnerClass(property);
  const nightModeClass = shouldGlow ? 'night-mode-marker-pulse' : '';

  // Luxury villa: rich metallic gold gradient pill — stands out as premium on any map
  const isLuxuryVilla = property.propertyType === 'luxury-villa';
  const displayPrice = isLuxuryVilla ? `✦ ${price}` : price;
  const pillFilter = isLuxuryVilla
    ? 'drop-shadow(0 0 7px rgba(212,168,0,0.85)) drop-shadow(0 0 14px rgba(200,140,0,0.45)) drop-shadow(0 2px 4px rgba(0,0,0,0.4))'
    : baseFilter;

  // Calculate dimensions based on price length - use pill shape for longer prices
  const baseWidth = getMarkerWidthForPrice(displayPrice);
  const baseHeight = 28;
  const scaledWidth = Math.round(baseWidth * zoomScale);
  const scaledHeight = Math.round(baseHeight * zoomScale);
  const hoverScale = isHovered ? 1.15 : 1;

  const hoverClass = isHovered ? 'drop-shadow-md' : '';

  // Luxury villa: branded pin (crown = signature, star = actively promoted)
  if (isLuxuryVilla) {
    const scaledW = Math.round(24 * zoomScale);
    const scaledH = Math.round(40 * zoomScale); // price label + pin
    const uid = `s${String(property.id).slice(-6)}`;
    const pal = getVillaMarkerPalette(property.listingType, property.status);
    const markerHtml = buildLuxuryVillaMarkerHTML(price, uid, pal, isActivelyPromoted ? 'star' : 'crown', 24);
    const svgHouseHtml = `
      <div class="promoted-marker-wrapper ${nightModeClass}" style="width:${scaledW}px;height:${scaledH}px;">
        <div class="${promotedInnerClass}" style="width:${scaledW}px;height:${scaledH}px;transform:scale(${hoverScale});transition:transform 0.3s cubic-bezier(0.34,1.56,0.64,1);">
          ${markerHtml}
        </div>
      </div>
    `;
    return L.divIcon({
      html: svgHouseHtml,
      className: hoverClass,
      iconSize: [scaledW, scaledH],
      iconAnchor: [scaledW / 2, scaledH], // anchor at pointer tip
      popupAnchor: [0, -scaledH],
    });
  }

  // Build SVG pill for all other property types
  const pillFill    = markerColor;
  const pillText    = 'white';
  const pillStroke  = strokeColorFinal;
  const pillStrokeW = ringWidth;

  // Wrap SVG in a container - the outer div stays in place, the inner div animates
  const svgHtml = `
    <div class="promoted-marker-wrapper ${nightModeClass}" style="width: ${scaledWidth}px; height: ${scaledHeight}px;">
      <div class="${promotedInnerClass}" style="width: ${scaledWidth}px; height: ${scaledHeight}px; transform: scale(${hoverScale}); transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);">
        <svg width="${scaledWidth}" height="${scaledHeight}" viewBox="0 0 ${baseWidth} ${baseHeight}" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: ${pillFilter};">
            <rect x="${pillStrokeW / 2}" y="${pillStrokeW / 2}" width="${baseWidth - pillStrokeW}" height="${baseHeight - pillStrokeW}" rx="${(baseHeight - pillStrokeW) / 2}" fill="${pillFill}" stroke="${pillStroke}" stroke-width="${pillStrokeW}"/>
            <text x="${baseWidth / 2}" y="${baseHeight / 2 + 1}" font-family="Inter, sans-serif" font-size="${11}" font-weight="800" fill="${pillText}" text-anchor="middle" dominant-baseline="middle">${price}</text>
        </svg>
      </div>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: hoverClass,
    iconSize: [scaledWidth, scaledHeight],
    iconAnchor: [scaledWidth / 2, scaledHeight / 2],
    popupAnchor: [0, -scaledHeight / 2],
  });
};
