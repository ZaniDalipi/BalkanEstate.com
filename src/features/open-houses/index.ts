/**
 * open-houses: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as DmyDateField } from './presentation/components/DmyDateField';
export { default as FormField } from './presentation/components/FormField';
export { default as ManageOpenHouses } from './presentation/components/ManageOpenHouses';
export { default as OpenHouseDraftFields } from './presentation/components/OpenHouseDraftFields';
export { default as OpenHouseSection } from './presentation/components/OpenHouseSection';
export { useOpenHouses } from './presentation/hooks/useOpenHouses';
export type { OpenHouseDraft } from './domain/openHouse';
export { formatOpenHouseWindow, openHouseWhen } from './domain/openHouseFormat';
export type { OpenHouseWhen } from './domain/openHouseFormat';
export { buildOpenHouseIcs } from './domain/openHouseIcs';
export { downloadIcs } from './presentation/dom/downloadIcs';
export { default as ClockTimeField } from './presentation/components/ClockTimeField';
