/**
 * Moved to src/shared/geo (P3-B6c); kept so existing importers are unchanged until B9.
 * (The old file's `import L from 'leaflet'` was unused and tree-shaken away, so the
 * shared table simply drops it: what loads with this path does not change.)
 */
export * from '@/src/shared/geo/countries';
