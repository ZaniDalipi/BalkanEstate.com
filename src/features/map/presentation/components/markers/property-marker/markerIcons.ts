import './mapMarkerStyles';
import i18n from 'i18next';
import L from 'leaflet';
import { isClosedListing } from '@/src/shared/map/closedListing';
import type { Property } from '@/src/shared/types/models';
import { markerEventTag, markerEventTagHtml } from '../../../dom/markerEventTag';
import { ZOOM_THRESHOLD } from './markerAppearance';
import { createSimpleMarkerIcon } from './simpleMarkerIcon';
import { createDetailedMarkerIcon } from './detailedMarkerIcon';

/**
 * Create appropriate marker icon based on zoom level
 * Supports night mode with glowing neon effects
 */
const createCustomMarkerIcon = (property: Property, zoom: number, isHovered: boolean = false, isNightMode: boolean = false): L.DivIcon => {
  const base = zoom < ZOOM_THRESHOLD
    ? createSimpleMarkerIcon(property, isHovered, isNightMode, zoom)
    : createDetailedMarkerIcon(property, isHovered, isNightMode, zoom);
  // "Open Sat" / "Auction Fri" above the pin when the owner planned one
  const tag = eventTagFor(property);
  if (!tag || typeof base.options.html !== 'string') return base;
  return L.divIcon({ ...base.options, html: `<div style="position:relative">${base.options.html}${markerEventTagHtml(tag)}</div>` });
};

const eventTagFor = (property: Property) => (isClosedListing(property) ? null : markerEventTag(property, new Date(), i18n.language, {
  openHouse: i18n.t('search:map.eventTag.openHouse', 'Open'),
  auction: i18n.t('search:map.eventTag.auction', 'Auction'),
  today: i18n.t('search:map.eventTag.today', 'today'),
}));

/**
 * Everything a marker's appearance is derived from.
 *
 * Two properties with the same signature produce byte-identical markup, so they
 * can share one icon; the same property with an unchanged signature can keep the
 * icon it already has. Anything the builders above read has to appear here, or a
 * change to it would not reach the map.
 */
const iconSignature = (
  property: Property,
  zoom: number,
  isHovered: boolean,
  isNightMode: boolean,
): string =>
  [
    property.id,
    zoom,
    isHovered ? 'h' : '',
    isNightMode ? 'n' : '',
    property.price,
    property.propertyType,
    property.listingType,
    property.isPromoted ? 'p' : '',
    property.promotionTier ?? '',
    property.promotionEndDate ?? '',
    property.hasUrgentBadge ? 'u' : '',
    // Sold and rented pins carry a translated word
    isClosedListing(property) ? `${property.status}:${i18n.language}` : '',
    // Open house / auction tag (changes with the day and language)
    eventTagFor(property)?.text ?? '',
  ].join('|');

/**
 * Icons, keyed by what they look like.
 *
 * Building one is a template string plus an `L.divIcon`, which is cheap on its
 * own and ruinous in bulk: the markers are rebuilt on every render of the layer
 * — a poll returning the same listings, a hover, a pan — and a *new* icon object
 * makes react-leaflet call `setIcon`, which throws away the marker's DOM and
 * parses fresh HTML for it. On a map showing a few hundred listings that was
 * seconds of main thread per render, for markers that had not changed at all.
 *
 * Handing back the same object for the same appearance makes those renders free:
 * react-leaflet compares the icon by identity, sees no change, and leaves the
 * DOM alone.
 *
 * Sharing one `L.DivIcon` between markers is safe — Leaflet builds a fresh
 * element from it per marker (`createIcon`), the icon itself is only options.
 */
const iconCache = new Map<string, L.DivIcon>();
/** Roughly a full map's worth of markers across a few zoom levels. */
const ICON_CACHE_LIMIT = 3000;

export const getMarkerIcon = (
  property: Property,
  zoom: number,
  isHovered: boolean,
  isNightMode: boolean,
): L.DivIcon => {
  const key = iconSignature(property, zoom, isHovered, isNightMode);
  const cached = iconCache.get(key);
  if (cached) return cached;

  const icon = createCustomMarkerIcon(property, zoom, isHovered, isNightMode);
  // Zooming across a wide range on a big result set is the only way to reach
  // this; dropping the lot is fine, the next render rebuilds what it needs.
  if (iconCache.size >= ICON_CACHE_LIMIT) iconCache.clear();
  iconCache.set(key, icon);
  return icon;
};
