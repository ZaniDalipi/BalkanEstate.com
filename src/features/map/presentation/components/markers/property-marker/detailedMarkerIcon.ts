import L from 'leaflet';
import type { Property } from '@/src/shared/types/models';
import { getVillaMarkerPalette, buildLuxuryVillaMarkerHTML } from '@/shared/map/villaMarker';
import { getMarkerScaleForZoom, getPromotedMarkerInnerClass, pinColorFor, markerPriceLabel, lightenColor } from './markerAppearance';

/**
 * Create detailed house-shaped marker for zoomed in view
 * Supports night mode with neon glow effects
 */
export const createDetailedMarkerIcon = (property: Property, isHovered: boolean = false, isNightMode: boolean = false, zoom: number = 12) => {
  const price = markerPriceLabel(property);
  const color = pinColorFor(property);
  const zoomScale = getMarkerScaleForZoom(zoom);

  // Check if property is actively promoted
  const isActivelyPromoted = property.isPromoted &&
    property.promotionEndDate &&
    property.promotionEndDate > Date.now();

  // Get stroke color based on urgent badge, promotion tier, or property type
  // Urgent = Red, Premium = Gold (1st), Highlight = Light Blue (2nd), Featured = Dark Purple (3rd)
  let strokeColor = '#FFFFFF';
  let strokeWidth = 2;

  // Urgent badge takes priority - red stroke
  if (property.hasUrgentBadge) {
    strokeColor = '#EF4444'; // Red for urgent properties
    strokeWidth = isHovered ? 4 : 3;
  } else if (isActivelyPromoted) {
    if (property.promotionTier === 'premium') {
      strokeColor = '#FFB800'; // Rich Gold for Premium Premiere (TOP tier)
    } else if (property.promotionTier === 'highlight') {
      strokeColor = '#0EA5E9'; // Light Blue/Sky for Highlight (2nd tier)
    } else if (property.promotionTier === 'featured') {
      strokeColor = '#7C3AED'; // Dark Purple/Violet for Featured (3rd tier)
    } else {
      strokeColor = '#9ca3af'; // gray-400 for standard
    }
    strokeWidth = isHovered ? 4 : 3;
  } else if (isHovered) {
    strokeColor = color; // Use property type color on hover
    strokeWidth = 4;
  }

  // Night mode: Promoted properties and urgent badges get glow effect
  const shouldGlow = isNightMode && (isActivelyPromoted || property.hasUrgentBadge);
  // Use red glow for urgent badges, cyan for promoted
  const nightModeGlow = property.hasUrgentBadge
    ? 'drop-shadow(0 0 10px rgba(239, 68, 68, 0.9)) drop-shadow(0 0 20px rgba(220, 38, 38, 0.6)) drop-shadow(0 0 30px rgba(185, 28, 28, 0.4))'
    : 'drop-shadow(0 0 10px rgba(0, 255, 255, 0.9)) drop-shadow(0 0 20px rgba(0, 200, 255, 0.6)) drop-shadow(0 0 30px rgba(0, 150, 255, 0.4))';
  const baseFilter = shouldGlow
    ? nightModeGlow
    : 'drop-shadow(0 4px 12px rgba(0,0,0,0.4))';

  // In night mode, use brighter colors but no special stroke for non-promoted
  const markerColor = isNightMode ? lightenColor(color, 20) : color;
  const strokeColorFinal = strokeColor;
  const pointerColor = isNightMode ? '#001a33' : '#003A96';

  const scale = isHovered ? 1.25 : 1;
  const promotedInnerClass = getPromotedMarkerInnerClass(property);

  // Luxury villa: rich metallic gold house marker — unmistakably premium
  const isLuxuryVilla = property.propertyType === 'luxury-villa';
  const finalPointerColor = isLuxuryVilla ? '#5C3A00' : pointerColor;
  const finalFilter = isLuxuryVilla
    ? `drop-shadow(0 0 10px rgba(212,168,0,0.9)) drop-shadow(0 0 20px rgba(200,140,0,0.5)) drop-shadow(0 4px 10px rgba(0,0,0,0.4))`
    : baseFilter;
  const nightModeClass = shouldGlow ? 'night-mode-marker-pulse' : '';
  const hoverClass = isHovered ? 'drop-shadow-md' : '';

  // Luxury villa: branded pin (crown = signature, star = actively promoted)
  if (isLuxuryVilla) {
    const scaledW = Math.round(28 * zoomScale);
    const scaledH = Math.round(45 * zoomScale); // price label + pin
    const uid = `d${String(property.id).slice(-6)}`;
    const pal = getVillaMarkerPalette(property.listingType, property.status);
    const markerHtml = buildLuxuryVillaMarkerHTML(price, uid, pal, isActivelyPromoted ? 'star' : 'crown', 28);
    const svgVillaHtml = `
      <div class="promoted-marker-wrapper ${nightModeClass}" style="width:${scaledW}px;height:${scaledH}px;">
        <div class="${promotedInnerClass}" style="width:${scaledW}px;height:${scaledH}px;transform-origin:bottom center;transform:scale(${scale});transition:all 0.4s cubic-bezier(0.34,1.56,0.64,1);">
          ${markerHtml}
        </div>
      </div>
    `;
    return L.divIcon({
      html: svgVillaHtml,
      className: hoverClass,
      iconSize: [scaledW, scaledH],
      iconAnchor: [scaledW / 2, scaledH], // anchor at pointer tip
      popupAnchor: [0, -scaledH],
    });
  }

  // Standard house-pin marker for all other property types
  const baseWidth = 52;
  const baseHeight = 42;
  const scaledWidth = Math.round(baseWidth * zoomScale);
  const scaledHeight = Math.round(baseHeight * zoomScale);
  const fontSize = Math.max(11, Math.round(14 * zoomScale));

  // Wrap SVG in a container - the outer div stays in place, the inner div animates
  const svgHtml = `
    <div class="promoted-marker-wrapper ${nightModeClass}" style="width: ${scaledWidth}px; height: ${scaledHeight}px;">
      <div class="${promotedInnerClass}" style="width: ${scaledWidth}px; height: ${scaledHeight}px;">
        <svg width="${scaledWidth}" height="${scaledHeight}" viewBox="0 0 70 56" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: ${finalFilter}; transform-origin: bottom center; transform: scale(${scale}); transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);">
            <path d="M35 56L25 44H45L35 56Z" fill="${finalPointerColor}" />
            <path d="M65 24.5V44H5V24.5L35 5L65 24.5Z" fill="${markerColor}" stroke="${strokeColorFinal}" stroke-width="${strokeWidth}" />
            <text x="35" y="30" font-family="Inter, sans-serif" font-size="${fontSize}" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">${price}</text>
        </svg>
      </div>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: hoverClass,
    iconSize: [scaledWidth, scaledHeight],
    iconAnchor: [scaledWidth / 2, scaledHeight],
    popupAnchor: [0, -scaledHeight],
  });
};
