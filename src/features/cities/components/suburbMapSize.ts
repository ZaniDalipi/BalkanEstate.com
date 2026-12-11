/**
 * Height of the neighbourhood map, shared by the map, its loading placeholder
 * and its empty state so nothing jumps when the map arrives.
 *
 * Most of a phone screen (svh: stable while the browser bar slides), at
 * least 440px, at most 820px; fixed heights on tablet and desktop. A phone
 * held sideways (`landscape:`, ~400px tall) gets nearly the whole height.
 */
export const SUBURB_MAP_HEIGHT =
  'h-[72svh] min-h-[440px] max-h-[820px] md:h-[640px] lg:h-[720px] landscape:h-[88svh] landscape:min-h-0';
